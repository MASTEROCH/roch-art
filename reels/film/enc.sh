#!/bin/zsh
# сборка из кадров: zsh enc.sh ru|en → master (1080p), site (720p, ~4 МБ), m (540p, ~1.6 МБ)
l=$1; C="-pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an"; V="out_color_matrix=bt709:out_range=tv,format=yuv420p"; I=(-v error -y -framerate 30 -i out-$l/%04d.jpg)
ffmpeg $I -vf "scale=$V" -c:v libx264 -preset medium -crf 17 ${=C} master-$l.mp4
ffmpeg $I -vf "scale=720:1280:flags=lanczos:$V" -c:v libx264 -preset slow -crf 26 -maxrate 1900k -bufsize 3800k ${=C} site-$l.mp4
ffmpeg $I -vf "scale=540:960:flags=lanczos:$V" -c:v libx264 -preset slow -crf 28 -maxrate 780k -bufsize 1560k ${=C} m-$l.mp4
