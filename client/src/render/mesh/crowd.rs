//! The people of every village at once would fill a third of the graphics
//! memory. A light figure of everyone is always at hand. The full one is
//! unpacked on a thread of its own when the camera comes near, and makes
//! room again after a while without company.
use super::{Library, Mesh, MeshId, decode};
use crate::{assets::Assets, render::gpu::Gpu};
use anyhow::Result;
use std::collections::HashMap;
use std::sync::mpsc::{Receiver, Sender, channel};

/// Metres at which the full figure is fetched, and at which it is shown.
pub const CALL: f32 = 30.;
pub const CLOSE: f32 = 20.;
/// Full figures that stay when nobody looks, and for how many frames.
const SEATS: usize = 36;
const PATIENCE: u64 = 900;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum State {
    Away,
    Called,
    Here,
}
struct Person {
    near: MeshId,
    far: MeshId,
    state: State,
    seen: u64,
}
type Parcel = (usize, Result<decode::Geometry>);
pub(super) struct Crowd {
    people: HashMap<usize, Person>,
    assets: Assets,
    calls: Sender<usize>,
    parcels: Receiver<Parcel>,
    frame: u64,
}
fn file(face: usize) -> String {
    format!("mesh/npc/{face}")
}
fn fetch(assets: &Assets, face: usize) -> Result<decode::Geometry> {
    decode::unpack(&assets.get(&file(face))?)
}
/// The number of a resident whose mesh can wait.
pub(super) fn resident(name: &str) -> Option<usize> {
    name.strip_prefix("mesh/npc/")?.parse().ok()
}
impl Crowd {
    pub(super) fn new(assets: &Assets) -> Self {
        let (calls, orders) = channel::<usize>();
        let (send, parcels) = channel();
        let store = assets.clone();
        // The thread ends by itself once the library is gone.
        std::thread::spawn(move || {
            for face in orders {
                if send.send((face, fetch(&store, face))).is_err() {
                    break;
                }
            }
        });
        Self {
            people: HashMap::new(),
            assets: assets.clone(),
            calls,
            parcels,
            frame: 0,
        }
    }
}
impl Library {
    /// Enters everyone in the book, with the light figure in both places.
    pub(super) fn settle(&mut self, faces: Vec<usize>) {
        for face in faces {
            let far = self.id(&format!("npc/{face}/far"));
            let near = self.insert(&format!("npc/{face}"), self.meshes[far].clone());
            let person = Person {
                near,
                far,
                state: State::Away,
                seen: 0,
            };
            self.crowd.people.insert(face, person);
        }
    }
    /// Once a frame: seat whoever has arrived and see off who is not needed.
    pub fn tend(&mut self, g: &Gpu) {
        self.crowd.frame += 1;
        if let Ok((face, shape)) = self.crowd.parcels.try_recv() {
            match shape {
                Ok(shape) => self.seat(g, face, &shape),
                Err(e) => eprintln!("Could not unpack resident {face}: {e:#}"),
            }
        }
        let crowd = &mut self.crowd;
        let here = crowd.people.values().filter(|p| p.state == State::Here);
        if here.count() > SEATS {
            let frame = crowd.frame;
            let idle = crowd
                .people
                .values_mut()
                .filter(|p| p.state == State::Here && p.seen + PATIENCE < frame)
                .min_by_key(|p| p.seen);
            if let Some(p) = idle {
                p.state = State::Away;
                self.meshes[p.near] = self.meshes[p.far].clone();
            }
        }
    }
    fn seat(&mut self, g: &Gpu, face: usize, shape: &decode::Geometry) {
        let Some(p) = self.crowd.people.get_mut(&face) else {
            return;
        };
        p.state = State::Here;
        p.seen = self.crowd.frame;
        self.meshes[p.near] = Mesh::upload(
            g,
            &file(face),
            &shape.vertices,
            &shape.indices,
            shape.count,
            shape.format,
        );
    }
    /// Someone is close enough to be recognised. Pictures cannot wait for
    /// the post and unpack the figure on the spot.
    pub fn call(&mut self, g: &Gpu, face: usize) {
        let Some(p) = self.crowd.people.get_mut(&face) else {
            return;
        };
        p.seen = self.crowd.frame;
        if p.state == State::Here || p.state == State::Called && !self.prompt {
            return;
        }
        if !self.prompt {
            p.state = State::Called;
            let _ = self.crowd.calls.send(face);
            return;
        }
        match fetch(&self.crowd.assets, face) {
            Ok(shape) => self.seat(g, face, &shape),
            Err(e) => eprintln!("Could not unpack resident {face}: {e:#}"),
        }
    }
    pub fn person(&self, face: usize, close: bool) -> MeshId {
        let p = &self.crowd.people[&face];
        if close && p.state == State::Here {
            p.near
        } else {
            p.far
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_full_figure_of_a_resident_waits_outside() {
        assert_eq!(resident("mesh/npc/17"), Some(17));
        assert_eq!(resident("mesh/npc/17/far"), None);
        assert_eq!(resident("mesh/hen"), None);
    }

    #[test]
    fn everyone_has_a_light_figure_that_asks_for_less() -> Result<()> {
        let assets = Assets::bundled()?;
        let mut met = 0;
        for face in assets.names().filter_map(resident) {
            // A sample from the whole book keeps the check quick.
            if face % 12 != 0 {
                continue;
            }
            let near = fetch(&assets, face)?;
            let far = decode::unpack(&assets.get(&format!("mesh/npc/{face}/far"))?)?;
            assert!(far.count * 2 < near.count, "{face}");
            assert!(far.count > 6000, "{face}");
            met += 1;
        }
        assert!(met > 10);
        Ok(())
    }
}
