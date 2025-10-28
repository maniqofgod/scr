const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const util = require('util');
const exec = util.promisify(require('child_process').exec);

// Daftar efek video yang tersedia
const VIDEO_EFFECTS = {
  none: { label: 'Tidak Ada Efek', filter: '' },
  blur: { label: 'Blur Ringan', filter: 'boxblur=luma_radius=2:luma_power=1' },
  sepia: { label: 'Efek Sepia', filter: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131' },
  brightness: { label: 'Kecerahan Tinggi', filter: 'eq=brightness=0.2' },
  contrast: { label: 'Kontras Tinggi', filter: 'eq=contrast=1.5' },
  grayscale: { label: 'Hitam Putih', filter: 'hue=s=0' },
  vintage: { label: 'Vintage', filter: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,boxblur=luma_radius=1:luma_power=1' },
  glow: { label: 'Efek Glow', filter: 'unsharp=7:7:2.5,eq=brightness=0.1' }
};

async function mergeAudioAndVideo(videoPath, audioPath, audioStartTime, audioEndTime, outputPath, audioVolume = 1.0, videoVolume = 0.5) {
    return new Promise(async (resolve, reject) => {
        try {
            // Validate input files
            if (!fs.existsSync(videoPath)) {
                throw new Error(`File video tidak ditemukan: ${videoPath}`);
            }

            if (!fs.existsSync(audioPath)) {
                throw new Error(`File audio tidak ditemukan: ${audioPath}`);
            }

            // Validate video file has video stream
            const hasVideoStream = await checkVideoHasStream(videoPath);
            if (!hasVideoStream) {
                throw new Error('Video file tidak memiliki stream video yang valid');
            }

            // Validate audio file has content
            const audioDuration = await getAudioDuration(audioPath);
            if (audioDuration <= 0) {
                throw new Error('File audio tidak memiliki durasi yang valid');
            }

            const ffmpegArgs = [
                '-y', // Overwrite output files without asking
                '-i', videoPath,
            ];
            // Get video duration for audio processing
            const videoDuration = await getVideoDuration(videoPath);
            console.log(`Video duration: ${videoDuration} detik`);

            // Determine audio end time - if 0 or not provided, use video duration
            let finalAudioEndTime = audioEndTime;
            if (audioEndTime === 0 || audioEndTime === undefined || audioEndTime === null) {
                finalAudioEndTime = videoDuration;
                console.log(`Audio EndTime diatur ke durasi video: ${finalAudioEndTime} detik`);
            }

            // Add audio input
            ffmpegArgs.push('-i', audioPath);

            // Build filter complex for trimming and volume adjustment
            let filterComplex = '';

            // Apply volume adjustment to video audio
            let videoAudioFilter = `volume=${videoVolume}`;

            // Use audio remix as primary audio, replace original video audio completely
            let audioRemixFilter = `volume=${audioVolume}`;

            // Get audio duration for validation
            const sourceAudioDuration = await getAudioDuration(audioPath);
            console.log(`Audio source duration: ${sourceAudioDuration} detik`);

            if (audioStartTime !== undefined && audioStartTime !== null && audioStartTime >= 0) {
                // Calculate required duration: from start time to end time (or video end)
                const requiredDuration = finalAudioEndTime - audioStartTime;

                console.log(`Required audio segment: start=${audioStartTime}s, end=${finalAudioEndTime}s, duration=${requiredDuration}s`);

                if (requiredDuration > 0) {
                    // Check if audio source has enough content
                    if (audioStartTime + requiredDuration <= sourceAudioDuration) {
                        // Use atrim with both start and duration to match required length
                        audioRemixFilter = `atrim=${audioStartTime}:${requiredDuration},asetpts=PTS-STARTPTS,volume=${audioVolume}`;
                        console.log(`Audio trimming: start=${audioStartTime}s, duration=${requiredDuration}s`);
                    } else if (audioStartTime < sourceAudioDuration) {
                        // Audio source doesn't have enough content, take what's available from start time
                        const availableDuration = sourceAudioDuration - audioStartTime;
                        audioRemixFilter = `atrim=${audioStartTime}:${availableDuration},asetpts=PTS-STARTPTS,volume=${audioVolume}`;
                        console.log(`Audio trimming: start=${audioStartTime}s, available duration=${availableDuration}s (shorter than required)`);
                    } else {
                        // Start time beyond audio duration, use silence or fallback
                        console.log(`Warning: Start time ${audioStartTime}s exceeds audio duration ${sourceAudioDuration}s`);
                        audioRemixFilter = `volume=0`; // Silent audio
                    }
                } else {
                    // Invalid duration, use from start time only
                    if (audioStartTime < sourceAudioDuration) {
                        audioRemixFilter = `atrim=${audioStartTime},asetpts=PTS-STARTPTS,volume=${audioVolume}`;
                        console.log(`Audio trimming: start=${audioStartTime}s (no duration limit)`);
                    } else {
                        console.log(`Warning: Start time ${audioStartTime}s exceeds audio duration ${sourceAudioDuration}s`);
                        audioRemixFilter = `volume=0`; // Silent audio
                    }
                }
            } else {
                // No start time specified, trim to match video duration if needed
                if (sourceAudioDuration > videoDuration) {
                    audioRemixFilter = `atrim=0:${videoDuration},asetpts=PTS-STARTPTS,volume=${audioVolume}`;
                    console.log(`Audio trimmed to video duration: ${videoDuration}s`);
                } else {
                    // Audio is shorter than or equal to video, use as is
                    audioRemixFilter = `volume=${audioVolume}`;
                    console.log(`Audio used as-is (shorter than or equal to video duration)`);
                }
            }

            // Use only audio remix as output, completely replace original video audio
            filterComplex = `[1:a]${audioRemixFilter}[aout]`;

            // Try the filter complex approach first
            let useSimpleApproach = false;

            try {
                // Test if filter complex will work by checking if audioRemixFilter is valid
                if (!audioRemixFilter || audioRemixFilter.trim() === '') {
                    throw new Error('Audio remix filter is empty');
                }

                console.log('Using filter complex approach');
                console.log('FFmpeg filter_complex:', filterComplex);
                console.log('Audio remix filter:', audioRemixFilter);

                ffmpegArgs.push(
                    '-filter_complex', filterComplex,
                    '-map', '0:v',      // Map video from first input
                    '-map', '[aout]',   // Map mixed audio
                    '-c:v', 'copy',     // Copy video codec
                    '-c:a', 'aac',      // Encode audio to AAC
                    '-strict', 'experimental',
                    outputPath
                );
            } catch (filterError) {
                console.log('Filter complex approach failed, trying simple approach:', filterError.message);
                useSimpleApproach = true;

                // Fallback to simple approach: just replace audio stream
                ffmpegArgs.push(
                    '-map', '0:v',      // Map video from first input
                    '-map', '1:a',      // Map audio from second input
                    '-c:v', 'copy',     // Copy video codec
                    '-c:a', 'aac',      // Encode audio to AAC
                    '-strict', 'experimental',
                    outputPath
                );
            }

            console.log('FFmpeg args:', ffmpegArgs);

            const ffmpeg = spawn('ffmpeg', ffmpegArgs);

            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    console.log('Penggabungan audio dan video berhasil.');
                    resolve(outputPath);
                } else {
                    console.error(`Proses FFmpeg keluar dengan kode ${code}`);
                    reject(new Error(`Proses FFmpeg keluar dengan kode ${code}`));
                }
            });

            ffmpeg.stderr.on('data', (data) => {
                console.error(`stderr FFmpeg: ${data}`);
            });

            ffmpeg.on('error', (err) => {
                console.error('Gagal memulai proses FFmpeg:', err);
                reject(err);
            });
        } catch (error) {
            console.error('Error in mergeAudioAndVideo:', error);
            reject(error);
        }
    });
}

function applyVideoEffect(videoPath, effect, outputPath, gpuAcceleration = false) {
    return new Promise((resolve, reject) => {
        if (!VIDEO_EFFECTS[effect]) {
            return reject(new Error(`Efek video '${effect}' tidak ditemukan.`));
        }

        const effectConfig = VIDEO_EFFECTS[effect];

        if (effect === 'none') {
            // Jika tidak ada efek, cukup copy file
            fs.copyFile(videoPath, outputPath, (err) => {
                if (err) {
                    reject(new Error(`Gagal menyalin video: ${err.message}`));
                } else {
                    console.log('Video berhasil disalin tanpa efek.');
                    resolve(outputPath);
                }
            });
            return;
        }

        const ffmpegArgs = [
            '-i', videoPath,
            '-vf', effectConfig.filter,
            '-c:a', 'copy', // Salin stream audio tanpa re-encoding
        ];

        if (gpuAcceleration) {
            ffmpegArgs.unshift('-hwaccel', 'cuda'); // Aktifkan akselerasi hardware CUDA
            ffmpegArgs.unshift('-hwaccel_output_format', 'cuda'); // Format output akselerasi hardware
            ffmpegArgs.push('-c:v', 'h264_nvenc'); // Gunakan encoder H.264 NVIDIA
            ffmpegArgs.push('-preset', 'fast'); // Preset untuk kecepatan
            ffmpegArgs.push('-gpu', '0'); // Tentukan GPU pertama (biasanya GPU diskrit)
        } else {
            ffmpegArgs.push('-c:v', 'libx264'); // Encoder H.264 default (CPU)
            ffmpegArgs.push('-preset', 'medium'); // Preset untuk kualitas/kecepatan seimbang
        }

        ffmpegArgs.push(outputPath);

        const ffmpeg = spawn('ffmpeg', ffmpegArgs);

        ffmpeg.on('close', (code) => {
            if (code === 0) {
                console.log(`Efek video '${effectConfig.label}' berhasil diterapkan.`);
                resolve(outputPath);
            } else {
                console.error(`Proses FFmpeg untuk efek '${effect}' keluar dengan kode ${code}`);
                reject(new Error(`Proses FFmpeg keluar dengan kode ${code}`));
            }
        });

        ffmpeg.stderr.on('data', (data) => {
            console.error(`stderr FFmpeg efek: ${data}`);
        });

        ffmpeg.on('error', (err) => {
            console.error(`Gagal memulai proses FFmpeg untuk efek '${effect}':`, err);
            reject(err);
        });
    });
}

async function getVideoDuration(videoPath) {
    try {
        const { stdout } = await exec(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`);
        return parseFloat(stdout);
    } catch (error) {
        console.error(`Gagal mendapatkan durasi video untuk ${videoPath}:`, error);
        throw new Error(`Gagal mendapatkan durasi video: ${error.message}`);
    }
}

async function getAudioDuration(audioPath) {
    try {
        const { stdout } = await exec(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`);
        return parseFloat(stdout);
    } catch (error) {
        console.error(`Gagal mendapatkan durasi audio untuk ${audioPath}:`, error);
        throw new Error(`Gagal mendapatkan durasi audio: ${error.message}`);
    }
}

async function checkVideoHasStream(videoPath) {
    try {
        const { stdout } = await exec(`ffprobe -v error -select_streams v:0 -show_entries stream=codec_type -of csv=p=0 "${videoPath}"`);
        return stdout.trim() === 'video';
    } catch (error) {
        console.error(`Gagal memeriksa stream video untuk ${videoPath}:`, error);
        return false;
    }
}

module.exports = {
    mergeAudioAndVideo,
    applyVideoEffect,
    getVideoDuration,
    getAudioDuration,
    checkVideoHasStream,
    VIDEO_EFFECTS
};