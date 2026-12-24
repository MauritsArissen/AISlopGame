//! Finishes a line that starts with a slash. Names of players, items and
//! places appear above the chat box while you type.
use super::{hud::Hud, skin::*};
use crate::{
    content::Rules,
    game::{
        Game,
        staff::{Command, everyday},
    },
};
use egui::{Key, Modifiers};

const ROWS: usize = 8;
const PITCH: f32 = 26.;
/// Two lines below the list: the shape of the command and what it does.
const FOOT: f32 = 48.;

#[derive(Debug, Clone, PartialEq)]
pub struct Choice {
    /// What ends up in the line.
    pub word: String,
    pub label: String,
    pub note: String,
    /// An item shows its icon and its colour.
    pub item: bool,
}
#[derive(Debug)]
pub struct Prompt {
    /// Missing while the name of the command is still being typed.
    pub command: Option<Command>,
    pub arg: usize,
    pub choices: Vec<Choice>,
    /// Where the unfinished word begins.
    start: usize,
    typed: String,
}
/// Case, spaces and punctuation never matter in a name.
fn squash(text: &str) -> String {
    text.to_lowercase()
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .collect()
}
/// Better matches come first: the start of the name, the start of a word in
/// it, then anywhere at all.
fn rank(query: &str, choice: &Choice) -> Option<usize> {
    let name = squash(&choice.label);
    if name.starts_with(query) || choice.word.to_lowercase().starts_with(query) {
        Some(0)
    } else if choice
        .label
        .split_whitespace()
        .any(|w| squash(w).starts_with(query))
    {
        Some(1)
    } else {
        name.contains(query).then_some(2)
    }
}
fn sift(query: &str, all: Vec<Choice>) -> Vec<Choice> {
    let query = squash(query);
    let mut kept: Vec<_> = all
        .into_iter()
        .filter_map(|c| rank(&query, &c).map(|k| (k, c)))
        .collect();
    let size = |c: &Choice| if query.is_empty() { 0 } else { c.label.len() };
    kept.sort_by_key(|(k, c)| (*k, c.note == "Person", size(c)));
    kept.into_iter().map(|(_, c)| c).take(60).collect()
}
fn plain(word: &str, note: &str) -> Choice {
    Choice {
        word: word.into(),
        label: word.into(),
        note: note.into(),
        item: false,
    }
}
fn players(g: &Game, r: &Rules) -> Vec<Choice> {
    let chosen = g.view.target.as_ref();
    let mut all: Vec<_> = g.snapshot.users.values().collect();
    all.sort_by_key(|p| (Some(&p.id) != chosen, p.id == g.snapshot.me.id));
    all.into_iter()
        .map(|p| {
            let class = r.classes.get(p.c).map_or("", |c| c.name.as_str());
            plain(&p.name, &format!("Level {} {class}", p.level))
        })
        .collect()
}
fn options(kind: &str, g: &Game, r: &Rules) -> Vec<Choice> {
    let places = || {
        let known = g.staff.iter().flat_map(|s| &s.places);
        known.map(|(word, name, kind)| Choice {
            word: word.clone(),
            label: name.clone(),
            note: kind.clone(),
            item: false,
        })
    };
    match kind {
        "player" => players(g, r),
        "where" => places().chain(players(g, r)).collect(),
        "item" => r
            .items
            .iter()
            .map(|(id, item)| Choice {
                word: id.clone(),
                label: item.name.clone(),
                note: match item.level {
                    0 => String::new(),
                    level => format!("Level {level}"),
                },
                item: true,
            })
            .collect(),
        "time" => [
            ("10m", "Ten minutes"),
            ("1h", "One hour"),
            ("1d", "One day"),
            ("7d", "One week"),
            ("30d", "Thirty days"),
            ("forever", "Until someone lifts it"),
        ]
        .map(|(word, note)| plain(word, note))
        .into(),
        _ => vec![],
    }
}
pub fn commands(g: &Game) -> Vec<Command> {
    let staff = g.staff.iter().flat_map(|s| s.commands.clone());
    staff.chain(everyday()).collect()
}
pub fn read(text: &str, g: &Game, r: &Rules) -> Option<Prompt> {
    let body = text.strip_prefix('/')?;
    let all = commands(g);
    let Some((name, mut rest)) = body.split_once(' ') else {
        let names = all.iter().map(|c| plain(&c.name, &c.note)).collect();
        return Some(Prompt {
            command: None,
            arg: 0,
            choices: sift(body, names)
                .into_iter()
                .filter(|c| c.word.starts_with(&body.to_lowercase()))
                .collect(),
            start: 1,
            typed: body.into(),
        });
    };
    let command = all
        .into_iter()
        .find(|c| c.name.eq_ignore_ascii_case(name))?;
    let mut arg = 0;
    let mut choices = vec![];
    while let Some(kind) = command.args.get(arg) {
        let kind = kind.trim_end_matches('?');
        rest = rest.trim_start();
        // Names of items and places have spaces in them, so they take the
        // rest of the line. A number after an item is an amount.
        let long = matches!(kind, "item" | "where");
        if long {
            let all = options(kind, g, r);
            let last = rest.rsplit(' ').next().unwrap_or_default();
            let counted = rest.contains(' ') && last.chars().all(|c| c.is_ascii_digit());
            let settled = |c: &Choice| {
                rest.ends_with(' ') && (c.word == rest.trim_end() || c.label == rest.trim_end())
            };
            if kind == "item" && (counted || all.iter().any(settled)) {
                arg += 1;
            } else if rest.len() > 1 || kind != "item" {
                choices = sift(rest, all);
            }
            break;
        }
        match rest.split_once(' ') {
            Some((_, next)) if !matches!(kind, "message" | "reason") => {
                rest = next;
                arg += 1
            }
            _ => {
                choices = sift(rest, options(kind, g, r));
                break;
            }
        }
    }
    Some(Prompt {
        start: text.len() - rest.len(),
        typed: rest.into(),
        command: Some(command),
        arg,
        choices,
    })
}
impl Prompt {
    /// The line with this choice in it, ready for the next word.
    pub fn complete(&self, text: &str, pick: usize) -> Option<String> {
        let choice = self.choices.get(pick)?;
        let more = match &self.command {
            Some(c) => self.arg + 1 < c.args.len(),
            None => true,
        };
        let space = if more { " " } else { "" };
        Some(format!("{}{}{space}", &text[..self.start], choice.word))
    }
    /// Enter finishes a half-typed name before it sends anything.
    pub fn unfinished(&self) -> bool {
        let needed = self.command.as_ref().is_none_or(|c| {
            let kind = c.args.get(self.arg).map_or("", String::as_str);
            matches!(kind, "player" | "item" | "where") || !self.typed.is_empty()
        });
        let query = squash(&self.typed);
        let exact =
            |c: &Choice| c.word.eq_ignore_ascii_case(&self.typed) || squash(&c.label) == query;
        needed && !self.choices.is_empty() && !self.choices.iter().any(exact)
    }
}
impl Hud {
    /// Reads the keys that belong to the list before the text field does.
    /// Returns the new line when a choice was taken.
    pub(super) fn prompting(&mut self, ui: &mut Ink, g: &Game) -> Option<String> {
        if self.pick.1 != self.chat {
            self.pick = (0, self.chat.clone());
        }
        let prompt = read(&self.chat, g, ui.rules)?;
        let n = prompt.choices.len();
        let mut take = None;
        if n > 0 {
            let (up, down, tab, enter) = ui.ui.input_mut(|i| {
                let none = Modifiers::NONE;
                (
                    i.consume_key(none, Key::ArrowUp),
                    i.consume_key(none, Key::ArrowDown),
                    i.consume_key(none, Key::Tab),
                    prompt.unfinished() && i.consume_key(none, Key::Enter),
                )
            });
            // The best match sits next to the text, so up moves away from it.
            if up {
                self.pick.0 = (self.pick.0 + 1) % n
            }
            if down {
                self.pick.0 = (self.pick.0 + n - 1) % n
            }
            if tab || enter {
                take = Some(self.pick.0)
            }
        }
        let shown = n.min(ROWS);
        let first = self.pick.0.saturating_sub(ROWS - 1);
        let line = self.speech(ui.screen);
        let bottom = line.top() - 2.;
        let r = Rect::from_min_max(
            pt(line.left(), bottom - FOOT - shown as f32 * PITCH - 8.),
            pt(line.left() + line.width().max(360.), bottom),
        );
        ui.block(r);
        ui.flat(r, alpha(SHADE, 247));
        ui.border(r, 1., BRASS);
        for (row, i) in (first..first + shown).enumerate() {
            let c = &prompt.choices[i];
            let line = box_at(
                r.left() + 4.,
                bottom - FOOT - (row + 1) as f32 * PITCH - 3.,
                r.width() - 8.,
                PITCH,
            );
            let picked = i == self.pick.0;
            if picked {
                ui.gradient(line, alpha(GOLD, 62), alpha(GOLD, 8), true);
            }
            let response = ui.sense(line, false);
            if response.hovered() {
                ui.flat(line, alpha(GOLD, 26));
            }
            if response.clicked() {
                take = Some(i)
            }
            let mut left = line.left() + 9.;
            let mut color = if picked { GOLD } else { WHITE };
            if let Some(item) = ui.rules.items.get(&c.word).filter(|_| c.item) {
                let icon = center(left + 10., line.center().y, 22., 22.);
                ui.item(item, icon);
                left += 29.;
                color = hex(&ui.rules.colors[item.q]);
            }
            let slash = if prompt.command.is_none() { "/" } else { "" };
            let name = format!("{slash}{}", c.label);
            ui.title(pt(left, line.center().y), LEFT, name, 15., color);
            let edge = pt(line.right() - 8., line.center().y);
            ui.label(edge, RIGHT, &c.note, 14., MUTED);
        }
        // The shape of the command, with the word you are at lit up.
        let base = pt(r.left() + 13., bottom - 33.);
        let below = base + v(0., 19.);
        let seam = box_at(r.left() + 8., bottom - FOOT, r.width() - 16., 1.4);
        ui.gradient(seam, RIM, alpha(RIM, 20), true);
        let Some(command) = &prompt.command else {
            let title = if n == 0 {
                "No such command"
            } else {
                "Commands"
            };
            ui.title(base, LEFT, title, 15., GOLD);
            ui.label(below, LEFT, "Tab completes   ·   ↑ ↓ choose", 14., PALE);
            return take.and_then(|i| prompt.complete(&self.chat, i));
        };
        let head = ui.title(base, LEFT, format!("/{}", command.name), 15., GOLD);
        let mut x = head.right() + 8.;
        for (i, arg) in command.args.iter().enumerate() {
            let text = match arg.strip_suffix('?') {
                Some(arg) => format!("[{arg}]"),
                None => arg.clone(),
            };
            let c = if i == prompt.arg { WHITE } else { MUTED };
            x = ui.label(pt(x, base.y), LEFT, text, 15., c).right() + 8.;
        }
        ui.label(below, LEFT, &command.note, 14., PALE);
        take.and_then(|i| prompt.complete(&self.chat, i))
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    use crate::{game::staff::Staff, net::Endpoint};
    use serde_json::json;

    fn table() -> (Game, Rules) {
        let rules = Rules::read(&crate::assets::Assets::bundled().unwrap()).unwrap();
        let mut g = Game::new(Endpoint::Local(1));
        g.staff = serde_json::from_value::<Staff>(json!({
            "commands":[
                {"name":"tp","note":"Travel","args":["where"]},
                {"name":"give","note":"Give items","args":["player","item","amount?"]},
                {"name":"ban","note":"Shut out","args":["player","time","reason?"]},
                {"name":"bag","note":"Look","args":["player"]}],
            "places":[["saltkeep","Salt Keep","Town"],["bellhaven","Bellhaven","Town"],["thepyramid","The Pyramid","Landmark"],["sal","Sal Keeper","Person"]]
        }))
        .ok();
        for (id, name) in [("p1", "Liora"), ("p2", "Marshal")] {
            let peer =
                serde_json::from_value(json!({"id":id,"name":name,"level":4,"c":0})).unwrap();
            g.snapshot.users.insert(id.into(), peer);
        }
        g.snapshot.me.id = "p2".into();
        (g, rules)
    }
    fn words(p: &Prompt) -> Vec<&str> {
        p.choices.iter().map(|c| c.word.as_str()).collect()
    }
    #[test]
    fn a_line_can_be_finished_word_by_word() {
        let (mut g, r) = table();
        assert!(read("hello", &g, &r).is_none());
        let p = read("/", &g, &r).unwrap();
        assert!(words(&p).contains(&"w") && words(&p).contains(&"give"));
        let p = read("/gi", &g, &r).unwrap();
        assert_eq!(words(&p), ["give"]);
        assert!(p.unfinished());
        assert_eq!(p.complete("/gi", 0).unwrap(), "/give ");
        // Your own name comes last, whoever you have selected first.
        assert_eq!(
            words(&read("/give ", &g, &r).unwrap()),
            ["Liora", "Marshal"]
        );
        g.view.target = Some("p2".into());
        assert_eq!(words(&read("/bag ", &g, &r).unwrap()), ["Marshal", "Liora"]);
        let p = read("/give li", &g, &r).unwrap();
        assert_eq!(p.complete("/give li", 0).unwrap(), "/give Liora ");
        let name = r.items["lance"].name.to_lowercase();
        let line = format!("/give Liora {}", &name[..name.len() - 1]);
        let p = read(&line, &g, &r).unwrap();
        assert_eq!((p.arg, words(&p)[0]), (1, "lance"));
        assert_eq!(p.complete(&line, 0).unwrap(), "/give Liora lance ");
        for line in ["/give Liora lance ", "/give Liora lance 3"] {
            let p = read(line, &g, &r).unwrap();
            assert!(p.arg == 2 && p.choices.is_empty() && !p.unfinished());
        }
        let p = read("/tp the py", &g, &r).unwrap();
        assert_eq!(p.complete("/tp the py", 0).unwrap(), "/tp thepyramid");
        assert_eq!(words(&read("/tp keep", &g, &r).unwrap())[0], "saltkeep");
        assert!(!read("/tp Salt Keep", &g, &r).unwrap().unfinished());
        assert!(!read("/tp 60 20", &g, &r).unwrap().unfinished());
        assert!(
            !read("/ban Liora 7d cheating again", &g, &r)
                .unwrap()
                .unfinished()
        );
        assert_eq!(read("/ban Liora 7d cheating", &g, &r).unwrap().arg, 2);
        assert!(read("/nothing here", &g, &r).is_none());
    }
    #[test]
    fn other_players_never_see_the_commands_of_a_game_master() {
        let (mut g, r) = table();
        g.staff = None;
        assert!(read("/give ", &g, &r).is_none());
        assert!(!words(&read("/", &g, &r).unwrap()).contains(&"give"));
        assert_eq!(words(&read("/w l", &g, &r).unwrap()), ["Liora", "Marshal"]);
    }
}
