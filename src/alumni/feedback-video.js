import { inspectVideo, VIDEO_BYTES } from '../shared/feedback-video.mjs';
import { asData } from './user-media.js';

// Only the selected local file is played. No microphone, camera or screen
// permission is needed. Preserve the original audio track for normal clips.
// Some mobile file pickers return application/octet-stream even for a
// camera clip. A suffix can help the decoder; it never bypasses inspectVideo.
function playbackType(file) {
  if (!file) return '';
  if (/^video\//i.test(file.type)) return file.type;
  if (file.type && file.type !== 'application/octet-stream') return '';
  const ext = file.name?.match(/\.(mp4|m4v|mov|webm)$/i)?.[1].toLowerCase();
  if (!ext) return '';
  return ext === 'mov' ? 'video/quicktime' : ext === 'webm' ? 'video/webm' : 'video/mp4';
}
export const isClip = file => !!playbackType(file);

function metadata(video, url, signal) {
  return new Promise((resolve, reject) => {
    const finish = (err) => {
      clearTimeout(timer);
      video.onloadedmetadata = video.onerror = null;
      signal.removeEventListener('abort', cancel);
      if (err) reject(Error(err));
      else resolve();
    };
    const cancel = () => finish('cancel');
    const timer = setTimeout(() => finish('play'), 12000);
    signal.addEventListener('abort', cancel, { once: true });
    video.preload = 'metadata';
    video.playsInline = true;
    video.onerror = () => finish('play');
    video.onloadedmetadata = () => finish(video.videoWidth && video.videoHeight ? '' : 'play');
    video.src = url;
    if (signal.aborted) cancel();
  });
}

const formats = [
  'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];
// Resize long edges locally when a phone recording would exceed the single
// request budget. Never truncate the clip or submit while it is processing.
async function compact(video, signal, progress) {
  const seconds = video.duration;
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 60.05) throw Error('duration');
  const canvas = document.createElement('canvas');
  const sound = window.AudioContext || window.webkitAudioContext;
  if (!canvas.captureStream || !window.MediaRecorder || !sound) throw Error('record');
  const type = formats.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) throw Error('record');
  const bits = Math.min(2100000, Math.floor((VIDEO_BYTES * 6.5) / Math.max(seconds, 1)) - 72000);
  const scale = Math.min(1, (bits > 840000 ? 960 : 640) / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.max(2, 2 * Math.round((video.videoWidth * scale) / 2));
  canvas.height = Math.max(2, 2 * Math.round((video.videoHeight * scale) / 2));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('record');
  const stream = canvas.captureStream(24),
    ac = new sound();
  let rec, raf, watch;
  const end = () => {
    if (rec && rec.state !== 'inactive') rec.stop();
  };
  try {
    const src = ac.createMediaElementSource(video),
      sink = ac.createMediaStreamDestination();
    src.connect(sink);
    await Promise.race([
      ac.resume(),
      new Promise((_, reject) => {
        watch = setTimeout(() => reject(Error('record')), 2800);
      }),
    ]);
    clearTimeout(watch);
    for (const track of sink.stream.getAudioTracks()) stream.addTrack(track);
    rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bits, audioBitsPerSecond: 64000 });
    return await new Promise((resolve, reject) => {
      const chunks = [];
      let count = 0,
        start = false,
        done = false;
      const abort = () => reject(Error('cancel'));
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      const bad = () => reject(Error('record'));
      rec.onerror = video.onerror = bad;
      rec.ondataavailable = (e) => {
        count += e.data.size;
        if (count > VIDEO_BYTES) reject(Error('large'));
        else if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        signal.removeEventListener('abort', abort);
        if (!done || !count) return bad();
        resolve(new Blob(chunks, { type: rec.mimeType }));
      };
      video.onended = () => {
        done = true;
        end();
      };
      video.onplaying = () => {
        if (start) return;
        start = true;
        const paint = () => {
          if (signal.aborted || done) return;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          progress(Math.min(99, Math.floor((video.currentTime / seconds) * 100)));
          raf = requestAnimationFrame(paint);
        };
        try {
          paint();
          rec.start(600);
        } catch {
          bad();
        }
      };
      watch = setTimeout(bad, Math.max(20000, seconds * 1600 + 10000));
      video.play().catch(bad);
    });
  } catch (error) {
    if (['cancel', 'duration', 'large'].includes(error.message)) throw error;
    throw Error('record');
  } finally {
    clearTimeout(watch);
    cancelAnimationFrame(raf);
    video.onerror = video.onended = video.onplaying = null;
    video.pause();
    end();
    for (const t of stream.getTracks()) t.stop();
    ac.close().catch(() => {});
    canvas.width = canvas.height = 1;
  }
}
export async function processClip(file, signal, progress) {
  const type = playbackType(file);
  if (!type || !file.size) throw Error('play');
  const video = document.createElement('video'),
    input = URL.createObjectURL(file.type === type ? file : file.slice(0, file.size, type));
  try {
    await metadata(video, input, signal);
    const sourceSeconds = video.duration;
    const compressed = file.size > VIDEO_BYTES;
    const blob = compressed ? await compact(video, signal, progress) : file;
    if (signal.aborted) throw Error('cancel');
    if (blob.size > VIDEO_BYTES) throw Error('large');
    const raw = new Uint8Array(await blob.arrayBuffer());
    const parsed = inspectVideo(raw);
    if (!parsed) throw Error('play');
    const clean = new Blob([raw], { type: parsed.mime });
    const url = URL.createObjectURL(clean);
    try {
      // Check the exact output attached to the note, not just the input.
      await metadata(video, url, signal);
      return {
        kind: 'video',
        mime: parsed.mime,
        bytes: await asData(clean),
        url,
        size: clean.size,
        width: video.videoWidth,
        height: video.videoHeight,
        seconds: Number.isFinite(sourceSeconds) ? Math.round(sourceSeconds) : 0,
        compressed,
      };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(input);
  }
}
