//! What the realm tells a game master at the door. Other players never
//! receive any of it, and every command is checked again on arrival.
use serde::Deserialize;
use std::collections::BTreeMap;

#[derive(Deserialize, Debug, Clone, PartialEq)]
pub struct Command {
    pub name: String,
    pub note: String,
    /// One word per value. A question mark means it can be left out.
    pub args: Vec<String>,
}
impl Command {
    pub fn usage(&self) -> String {
        let mut text = format!("/{}", self.name);
        for arg in &self.args {
            text += &match arg.strip_suffix('?') {
                Some(arg) => format!(" [{arg}]"),
                None => format!(" {arg}"),
            };
        }
        text
    }
}
#[derive(Deserialize, Debug, Clone, Default)]
pub struct Staff {
    pub commands: Vec<Command>,
    /// The word to type for a place, its name and what it is.
    pub places: Vec<(String, String, String)>,
}
/// Everything a hero owns, as the realm showed it to a game master.
#[derive(Deserialize, Debug, Clone, Default)]
#[serde(default)]
pub struct Dossier {
    pub name: String,
    pub account: String,
    pub online: bool,
    pub level: u32,
    pub c: usize,
    pub spec: usize,
    pub coins: u32,
    pub capacity: usize,
    pub inventory: BTreeMap<String, u32>,
    pub gear: BTreeMap<String, String>,
    pub bank: BTreeMap<String, u32>,
}
pub fn everyday() -> Vec<Command> {
    [
        ("w", "Whisper to a player", "player message"),
        ("r", "Answer the last whisper", "message"),
        ("p", "Speak to your party", "message"),
        ("s", "Speak to everyone nearby", "message"),
        ("world", "Speak to the whole realm", "message"),
        ("invite", "Invite a player to your party", "player"),
        ("leave", "Leave your party", ""),
        ("help", "List every command", ""),
    ]
    .map(|(name, note, args)| Command {
        name: name.into(),
        note: note.into(),
        args: args.split_whitespace().map(String::from).collect(),
    })
    .into()
}
