use std::{env,fs,io::{self,Read}};
use ckb_testtool::{context::Context,builtin::ALWAYS_SUCCESS,ckb_types::{bytes::Bytes,core::TransactionBuilder,packed::{CellInput,CellOutput},prelude::*}};
fn number(v:&serde_json::Value)->u64{v.as_u64().unwrap_or_else(||v.as_str().unwrap().parse().unwrap())}
fn main(){
 let mut raw=String::new();io::stdin().read_to_string(&mut raw).unwrap();let input:serde_json::Value=serde_json::from_str(&raw).unwrap();
 let mut context=Context::default();
 let lock_out=context.deploy_cell(ALWAYS_SUCCESS.clone());let lock=context.build_script(&lock_out,Bytes::new()).unwrap();
 let script_out=context.deploy_cell(Bytes::from(fs::read(env::args().nth(1).unwrap()).unwrap()));let script=context.build_script(&script_out,Bytes::new()).unwrap();
 let before=Bytes::from(number(&input["before"]).to_le_bytes().to_vec());let after=if input["malformed"].as_bool()==Some(true){Bytes::from(vec![0u8])}else{Bytes::from(number(&input["after"]).to_le_bytes().to_vec())};
 let cell=CellOutput::new_builder().capacity(200_00000000u64).lock(lock).type_(Some(script).pack()).build();
 let outpoint=context.create_cell(cell.clone(),before);
 let tx=TransactionBuilder::default().input(CellInput::new_builder().previous_output(outpoint).build()).output(cell).output_data(after.pack()).build();
 let tx=context.complete_tx(tx);let passed=context.verify_tx(&tx,20_000_000).is_ok();println!("{}",passed);
}
