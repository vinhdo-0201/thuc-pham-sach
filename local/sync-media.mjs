// Vinext/Workers serves a static public folder. Refresh the manifest on
// each build without creating or deleting any files in the Pages deployment.
import {writeFile} from 'node:fs/promises';
import {library} from './media.mjs';

const list=await library('public/media');
await writeFile('public/media/playlist.json',JSON.stringify(list,null,2)+'\n');
