use super::Game;
use crate::net::replication::s;
use serde_json::{Value, json};

#[derive(Debug)]
pub struct Line {
    pub kind: String,
    pub text: String,
    pub contact: Option<String>,
    pub outgoing: bool,
    /// A game master wrote it. Only the realm can say so.
    pub master: bool,
}

impl Line {
    pub fn label(&self) -> &str {
        match self.kind.as_str() {
            "whisper" if self.outgoing => "To",
            "whisper" => "From",
            "party" => "Party",
            "world" => "World",
            "local" => "Local",
            _ => "",
        }
    }
}

impl Game {
    fn push_line(&mut self, line: Line) {
        self.notices.push_back(line);
        while self.notices.len() > 100 {
            self.notices.pop_front();
        }
    }
    pub fn log(&mut self, kind: &str, text: &str) {
        self.push_line(Line {
            kind: kind.into(),
            text: text.into(),
            contact: None,
            outgoing: false,
            master: false,
        });
    }
    pub(super) fn receive_chat(&mut self, m: &Value) {
        let kind = s(&m["ch"]);
        let incoming = s(&m["id"]) != self.snapshot.me.id;
        let outgoing = kind == "whisper" && !incoming;
        let name = s(&m[if outgoing { "toName" } else { "name" }]);
        if kind == "whisper" {
            if incoming {
                self.last_whisper = Some(name.to_owned())
            }
        } else {
            self.bubbles.push((
                s(&m["id"]).to_owned(),
                s(&m["text"]).to_owned(),
                self.time + 4.4,
            ));
        }
        self.push_line(Line {
            kind: kind.into(),
            text: s(&m["text"]).to_owned(),
            contact: Some(name.into()),
            outgoing,
            master: m["master"] == true && !outgoing,
        });
    }
    pub fn chat(&mut self, text: &str, channel: &str) {
        let text = text.trim();
        if text.is_empty() {
            return;
        }
        let (command, body) = text.split_once(char::is_whitespace).unwrap_or((text, ""));
        let body = body.trim();
        let id = |name: &str| {
            self.snapshot
                .users
                .values()
                .find(|p| p.name.eq_ignore_ascii_case(name))
                .map(|p| p.id.clone())
        };
        match command.to_ascii_lowercase().as_str(){
            "/leave"=>self.send(json!({"t":"leave"})),
            "/invite"=>self.send(json!({"t":"invite","id":id(body)})),
            "/w"|"/tell"|"/whisper"|"/r"|"/reply"=>{
                let reply=matches!(command.to_ascii_lowercase().as_str(),"/r"|"/reply");
                let (to,msg)=if reply {
                    let Some(name)=self.last_whisper.as_deref() else{
                        return self.notify("error","No one has whispered you yet.")
                    };
                    (name,body)
                }else{body.split_once(char::is_whitespace).unwrap_or(("",""))};
                if msg.trim().is_empty(){return self.notify("error","Use /w Name message or /r message.")}
                let Some(to)=id(to) else{return self.notify("error","That player is offline.")};
                self.send(json!({"t":"chat","ch":"whisper","id":to,"text":msg.trim()}))
            }
            cmd@("/p"|"/s"|"/world")=>self.send(json!({"t":"chat","ch":match cmd{"/p"=>"party","/s"=>"local",_=>"world"},"text":body})),
            "/help"=>{
                let mut all=super::staff::everyday();
                all.extend(self.staff.iter().flat_map(|s|s.commands.clone()));
                for c in all{self.log("info",&format!("{}   ·   {}",c.usage(),c.note))}
            }
            cmd if cmd.starts_with('/')=>{
                let known=|s:&super::staff::Staff|s.commands.iter().any(|c|c.name==cmd[1..]);
                if self.staff.as_ref().is_some_and(known){
                    return self.send(json!({"t":"staff","text":text,"target":self.view.target}))
                }
                self.notify("error",&format!("There is no command called {cmd}. Type / to see them."))
            }
            _=>self.send(json!({"t":"chat","ch":channel,"text":text})),
        }
    }
}
