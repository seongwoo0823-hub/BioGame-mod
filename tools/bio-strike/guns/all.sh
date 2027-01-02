#!/bin/bash
# 모두 다시 굽기
for g in ${@:-rifle smg shotgun sniper launcher burner cryo parts gear}; do bash "$(dirname "$0")/run.sh" bake.py $g smp=48 | grep "용량\|그림\|Error\|error\|합\|Trace\|assert"; done
