use std::io::{self,Read};
mod solution;
fn main(){let mut s=String::new();io::stdin().read_to_string(&mut s).unwrap();let input=serde_json::from_str(&s).unwrap();println!("{}",solution::solve(input));}
