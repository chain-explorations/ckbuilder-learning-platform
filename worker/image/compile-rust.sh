#!/bin/sh
set -eu
export CARGO_HOME=/usr/local/cargo
if [ "$1" = rust ]; then
 cp -r /opt/host /work/project
 cp -r /submission/. /work/project/src/
 cp /submission/main.rs /work/project/src/solution.rs
 cp /opt/host/src/main.rs /work/project/src/main.rs
 CARGO_TARGET_DIR=/work/target cargo build --offline --locked --release --manifest-path /work/project/Cargo.toml >&2
 cp /work/target/release/learner-host /work/program
else
 cp -r /opt/script /work/project
 cp -r /submission/. /work/project/src/
 CARGO_TARGET_DIR=/work/target cargo build --offline --locked --release --target riscv64imac-unknown-none-elf --manifest-path /work/project/Cargo.toml >&2
 cp /work/target/riscv64imac-unknown-none-elf/release/learner-script /work/script
fi
