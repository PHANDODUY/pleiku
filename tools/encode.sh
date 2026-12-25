#!/bin/bash
# Nén các lớp PNG thành mảng KTX2. bash encode.sh <basisu> <thư mục PNG> <thư mục ra> <cỡ> <tên> <A|N|M> <số lớp>
# A: màu + độ cao hoặc độ trong. N: pháp tuyến, trục x và y nén thành hai lát riêng cho nét. M: mặt nạ (sáng đèn, kính, kim loại, độ bóng).
set -e; B=$1; S=$2; O=$3; Z=$4; N=$5; K=$6; C=$7; mkdir -p "$O"; T=$(mktemp -d); RS=""; [ "$Z" != "0" ] && RS="-resample ${Z/x/ }"; [[ "$Z" != "0" && "$Z" != *x* ]] && RS="-resample $Z $Z"
if [ "$K" = "A" ]; then OPT="-etc1s -q 200 -comp_level 2 -mip_srgb"; elif [ "$K" = "M" ]; then OPT="-etc1s -q 190 -comp_level 2 -linear -mip_linear"; else OPT="-etc1s -q 255 -comp_level 2 -linear -mip_linear -separate_rg_to_color_alpha"; fi
cd "$T"; "$B" -ktx2 -tex_type 2darray -mipmap -y_flip $RS $OPT -multifile_printf "$S/$K%02u.png" -multifile_num "$C" -multifile_first 0 -output_file "$O/$N.ktx2" > "$T/log" 2>&1 || { tail -20 "$T/log"; exit 1; }
rm -rf "$T"; ls -la "$O/$N.ktx2"
