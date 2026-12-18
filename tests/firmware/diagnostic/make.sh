set -eu
for chip in c3 s3; do
 if [ "$chip" = c3 ];then pre=riscv32-esp; address=0x40380000; flags="-DC3 -march=rv32imc -mabi=ilp32 -msmall-data-limit=0"; else pre=xtensa-esp32s3; address=0x40380000; flags="-mtext-section-literals"; fi
 echo "ENTRY(launch) SECTIONS { .text $address : { *(.literal*) *(.text*) } .data 0x3fc92000 : { *(.rodata*) *(.data*) } }" > demo.ld
 "$PKG/toolchain-$pre/bin/$pre-elf-gcc" -Os -nostdlib $flags -Tdemo.ld -o "$chip.elf" main.c
 python3 -m esptool --chip esp32$chip elf2image --output "$chip.bin" "$chip.elf"
 sha256sum "$chip.bin"
done
