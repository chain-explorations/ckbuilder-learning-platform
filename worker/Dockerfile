FROM rust:1.95-bookworm@sha256:6258907abe69656e41cd992e0b705cdcfabcbbe3db374f92ed2d47121282d4a1 AS rust-build
RUN apt-get update && apt-get install -y --no-install-recommends clang && rm -rf /var/lib/apt/lists/*
RUN rustup target add riscv64imac-unknown-none-elf
ENV CC_riscv64imac_unknown_none_elf=clang
COPY image/host /opt/host
RUN cargo build --locked --release --manifest-path /opt/host/Cargo.toml
COPY image/script /opt/script
RUN cargo build --locked --release --target riscv64imac-unknown-none-elf --manifest-path /opt/script/Cargo.toml
COPY image/harness /opt/harness
RUN cargo build --locked --release --manifest-path /opt/harness/Cargo.toml
FROM node:24-bookworm-slim@sha256:0e0ff40c39bc087845bfb27465a0df4ea419520094bc35842ff83dd8cbe6f9b6
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev clang && rm -rf /var/lib/apt/lists/*
COPY --from=rust-build /usr/local/cargo /usr/local/cargo
COPY --from=rust-build /usr/local/rustup /usr/local/rustup
COPY --from=rust-build /opt/host /opt/host
COPY --from=rust-build /opt/script /opt/script
COPY --from=rust-build /opt/harness/target/release/ckbuilder-harness /opt/runner/harness
ENV CC_riscv64imac_unknown_none_elf=clang
ENV PATH="/usr/local/cargo/bin:${PATH}" RUSTUP_HOME=/usr/local/rustup CARGO_HOME=/usr/local/cargo
WORKDIR /opt/runner
COPY image/package.json image/package-lock.json ./
RUN npm ci --omit=dev
COPY image/compile.mjs image/execute.mjs image/compile-rust.sh ./
RUN chmod 755 compile-rust.sh && chmod -R a+rX /usr/local/cargo /usr/local/rustup /opt
USER 65534:65534
