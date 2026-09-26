#![no_std]
#![no_main]
use ckb_std::{entry, default_alloc, ckb_constants::Source, high_level::load_cell_data, error::SysError};
entry!(main);
default_alloc!();
fn main()->i8 {
 let output=match load_cell_data(0,Source::GroupOutput){Ok(v)=>v,Err(_)=>return 5};
 if output.len()!=8 || !matches!(load_cell_data(1,Source::GroupOutput),Err(SysError::IndexOutOfBound)){return 6;}
 let after=u64::from_le_bytes(output.try_into().unwrap());
 match load_cell_data(0,Source::GroupInput){
  Err(SysError::IndexOutOfBound)=>if after==0 {0}else{7},
  Ok(input)=>{
   if input.len()!=8 || !matches!(load_cell_data(1,Source::GroupInput),Err(SysError::IndexOutOfBound)){return 6;}
   let before=u64::from_le_bytes(input.try_into().unwrap());
   if before.checked_add(1)==Some(after){0}else{7}
  },
  Err(_)=>5
 }
}
