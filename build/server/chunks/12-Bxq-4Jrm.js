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

const index = 12;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CBv8pyf3.js')).default;
const server_id = "src/routes/admin/scrap-tickets/+page.server.js";
const imports = ["_app/immutable/nodes/12.CwTJQzwP.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/TWoP20JI.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/3bfzTCuz.js"];
const stylesheets = ["_app/immutable/assets/12.DJWqgjc9.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=12-Bxq-4Jrm.js.map
