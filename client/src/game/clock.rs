//! The sky of the realm keeps Greenwich time. High noon is at 12:00 GMT for
//! everyone, a day takes a real day, and the clocks in town show real hours.
use std::time::{Instant, SystemTime, UNIX_EPOCH};

pub const DAY: f64 = 86_400.;
pub const HOUR: f64 = 3_600.;
/// The bell counts the hour with one stroke every two seconds.
pub const STROKE: f64 = 2.04;

/// Seconds of the day in Greenwich and the moment they were read. A clock
/// that was never read off again stands still, for a picture.
pub struct Clock {
    utc: f64,
    since: Option<Instant>,
}
impl Default for Clock {
    /// This computer's own idea of the time, until a realm knows better.
    fn default() -> Self {
        let now = SystemTime::now().duration_since(UNIX_EPOCH);
        let mut clock = Self {
            utc: 0.,
            since: None,
        };
        clock.set(now.map_or(DAY / 2., |d| d.as_secs_f64()));
        clock
    }
}
impl Clock {
    pub fn set(&mut self, utc: f64) {
        self.utc = utc.rem_euclid(DAY);
        self.since = Some(Instant::now());
    }
    /// Stop at a number of seconds after noon.
    pub fn hold(&mut self, noon: f64) {
        self.utc = (noon + DAY / 2.).rem_euclid(DAY);
        self.since = None;
    }
    fn utc(&self) -> f64 {
        (self.utc + self.since.map_or(0., |at| at.elapsed().as_secs_f64())).rem_euclid(DAY)
    }
    /// Seconds since the sun was last at its highest.
    pub fn noon(&self) -> f64 {
        (self.utc() - DAY / 2.).rem_euclid(DAY)
    }
    /// The time as a clock on a shelf would show it.
    pub fn face(&self) -> String {
        let minutes = (self.utc() / 60.) as u32;
        format!("{:02}:{:02}", minutes / 60, minutes % 60)
    }
}
/// How often the bell sounds in the hour that starts here, from one to
/// twelve. Seconds count from noon.
pub fn strokes(noon: f64) -> u32 {
    match (noon / HOUR).floor().rem_euclid(12.) as u32 {
        0 => 12,
        n => n,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn noon_in_greenwich_is_noon_in_the_realm() {
        let mut clock = Clock::default();
        clock.set(20_810. * DAY + 12. * HOUR);
        assert!(clock.noon() < 1.);
        assert_eq!(clock.face(), "12:00");
        for (utc, noon, face, bell) in [
            (0., 43_200., "00:00", 12),
            (6.5 * HOUR, 66_600., "06:30", 6),
            (13. * HOUR + 59., 3_659., "13:00", 1),
            (DAY - 1., 43_199., "23:59", 11),
        ] {
            clock.set(utc);
            assert!((clock.noon() - noon).abs() < 1., "{face}");
            assert_eq!(clock.face(), face);
            assert_eq!(strokes(noon), bell, "{face}");
            clock.hold(noon);
            assert_eq!((clock.noon(), clock.face().as_str()), (noon, face));
        }
        // Without a realm the computer knows the time as well.
        let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap();
        let apart = Clock::default().utc() - now.as_secs_f64().rem_euclid(DAY);
        assert!(apart.abs() < 2. || apart.abs() > DAY - 2.);
    }
}
