// One allowlist for GitHub, Pages, the local server and staff file selection.
// A container name is not a guarantee that the browser can decode its tracks.
const groups={
  'video/mp4':'mp4 m4v mp4v f4v ismv',
  'video/webm':'webm',
  'video/quicktime':'mov qt',
  'video/x-matroska':'mkv mk3d',
  'video/x-msvideo':'avi divx xvid',
  'video/x-flv':'flv',
  'video/x-ms-wmv':'wmv asf',
  'video/ogg':'ogv ogg ogm',
  'video/mpeg':'mpg mpeg mpe m1v m2v mpv vob mod',
  'video/mp2t':'ts m2ts mts m2t tod',
  'video/3gpp':'3gp 3gpp',
  'video/3gpp2':'3g2 3gpp2',
  'video/h264':'264 h264 avc',
  'video/h265':'265 h265 hevc',
  'video/av1':'av1',
  'video/dv':'dv dif',
  'application/mxf':'mxf',
  'application/vnd.rn-realmedia':'rm rmvb',
  'application/octet-stream':'amv bik dvr-ms gxf ivf m2p mjpg mjpeg nut nsv roq trp wtv y4m'
};
const mime=new Map(Object.entries(groups).flatMap(([type,names])=>names.split(' ').map(ext=>[ext,type])));
export const videoAccept=['video/*',...Array.from(mime.keys(),ext=>'.'+ext)].join(',');
export const videoType=name=>mime.get(/\.([a-z0-9-]+)$/i.exec(name)?.[1].toLowerCase());
export function mediaName(kind,name){
  if(typeof name!=='string'||!name||/^[.]|[\/\\\x00-\x1f]/.test(name))return false;
  return kind==='tv'?!!videoType(name):kind==='music'&&/\.mp3$/i.test(name);
}
