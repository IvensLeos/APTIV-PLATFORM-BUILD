import { u as usesFixtureHistory } from './fixtures-BiAalZTH.js';
import 'cheerio';
import 'node:fs/promises';
import 'node:path';

//#region src/routes/admin/scrap-tickets/+page.server.js
async function load() {
	const fixtureMode = usesFixtureHistory();
	return {
		fixtureMode,
		samples: []
	};
}

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 11;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CBv8pyf3.js')).default;
const server_id = "src/routes/admin/scrap-tickets/+page.server.js";
const imports = ["_app/immutable/nodes/11.Dr2ytQcm.js","_app/immutable/chunks/DHw-IyYA.js","_app/immutable/chunks/CItELRlb.js","_app/immutable/chunks/7c3xvLyf.js","_app/immutable/chunks/CuyqONxg.js"];
const stylesheets = ["_app/immutable/assets/11.DJWqgjc9.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=11-CBm2dkpG.js.map
