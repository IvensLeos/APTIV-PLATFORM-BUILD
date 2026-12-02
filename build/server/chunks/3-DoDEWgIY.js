import { a as plantNowAsUtc } from './plantTime-C7qAh_cg.js';
import { r as requireRole } from './access-DAZySCgG.js';
import { c as connectDB } from './db-BvaPBFyI.js';
import { f as fanoutReal, m as missingFanout, S as STANDARD_FANOUT, b as buildBackflushChain } from './backflush-VlShofVT.js';
import { f as fail, r as redirect } from './index-CRFfcpCQ.js';
import './shifts-BYGd7DZC.js';
import './shared-server-9-2j12mp.js';
import './log-Dpp269sc.js';
import 'mongodb';
import './plantAreas-DImca8Fn.js';
import './index-DBqjc0Yf.js';

//#region src/lib/server/backflush.js
var PART = /^[0-9]{8}$/;
function text$1(value) {
	return String(value || "").trim().toUpperCase();
}
async function loadBackflushChain(db, part) {
	const number = text$1(part);
	if (!PART.test(number)) return {
		part: number,
		error: "Enter an 8-digit part number."
	};
	const [item, rows] = await Promise.all([db.collection("ITEMS").findOne({ PARTNUMBER: number }, { projection: {
		_id: 0,
		PARTNUMBER: 1,
		FAMILY: 1,
		TYPE: 1,
		LEVEL: 1
	} }), db.collection("PART_CONVERSIONS").find({ SERVER_PARTNUMBER: number }).toArray()]);
	const procs = {};
	for (const row of rows) procs[text$1(row.SERVER_PROCESS)] = text$1(row.REAL_PARTNUMBER);
	const built = buildBackflushChain(number, item, procs);
	const reals = [...new Set(built.steps.map((step) => step.real).filter((value) => value && value !== number))];
	const related = reals.length ? await db.collection("ITEMS").find({ PARTNUMBER: { $in: reals } }, { projection: {
		_id: 0,
		PARTNUMBER: 1,
		FAMILY: 1,
		LEVEL: 1
	} }).toArray() : [];
	const byPart = new Map(related.map((row) => [row.PARTNUMBER, row]));
	return {
		part: number,
		family: item?.FAMILY || "",
		type: item?.TYPE || "",
		level: item?.LEVEL || "",
		scope: built.scope,
		steps: built.steps.map((step) => {
			const info = byPart.get(step.real);
			return {
				...step,
				realFamily: step.same ? item?.FAMILY || "" : info?.FAMILY || "",
				realLevel: step.same ? item?.LEVEL || "" : info?.LEVEL || ""
			};
		}),
		gaps: built.gaps
	};
}
/** Writes the missing XRAY / ICT / PTH rows into PART_CONVERSIONS from the SMT side that already names the board. */
async function writeStandardFanout(db, part) {
	const number = text$1(part);
	if (!PART.test(number)) return { error: "Enter an 8-digit part number." };
	const [item, rows] = await Promise.all([db.collection("ITEMS").findOne({ PARTNUMBER: number }, { projection: { TYPE: 1 } }), db.collection("PART_CONVERSIONS").find({ SERVER_PARTNUMBER: number }).toArray()]);
	const procs = {};
	let family = "";
	let source = "";
	for (const row of rows) {
		procs[text$1(row.SERVER_PROCESS)] = text$1(row.REAL_PARTNUMBER);
		if (!family && row.FAMILY) family = text$1(row.FAMILY);
		if (!source && row.SERVER_SOURCE) source = text$1(row.SERVER_SOURCE);
	}
	const fanout = fanoutReal(number, procs);
	if (!fanout) return { error: "This part has no SMT conversion to a different board." };
	const missing = new Set(missingFanout(number, procs, item?.TYPE || "").map((gap) => gap.process));
	const now = plantNowAsUtc();
	const writes = [];
	for (const process of STANDARD_FANOUT) {
		if (!missing.has(process) || procs[process]) continue;
		writes.push({ updateOne: {
			filter: {
				SERVER_PARTNUMBER: number,
				SERVER_PROCESS: process
			},
			update: { $set: {
				SERVER_PARTNUMBER: number,
				SERVER_PROCESS: process,
				REAL_PARTNUMBER: fanout.real,
				FAMILY: family || "N/A",
				...source ? { SERVER_SOURCE: source } : {},
				UPDATED_AT: now
			} },
			upsert: true
		} });
	}
	if (!writes.length) return {
		part: number,
		real: fanout.real,
		written: []
	};
	await db.collection("PART_CONVERSIONS").bulkWrite(writes, { ordered: false });
	return {
		part: number,
		real: fanout.real,
		written: writes.map((op) => op.updateOne.filter.SERVER_PROCESS)
	};
}
//#endregion
//#region src/routes/admin/backflush/+page.server.js
var load = async ({ locals, url }) => {
	requireRole(locals, ["SUPERVISOR", "ADMIN"]);
	const part = String(url.searchParams.get("part") || "").trim();
	if (!part) return {
		query: "",
		chain: null
	};
	return {
		query: part,
		chain: await loadBackflushChain(await connectDB(), part)
	};
};
var actions = { fill: async ({ request, locals }) => {
	requireRole(locals, ["SUPERVISOR", "ADMIN"]);
	const form = await request.formData();
	const result = await writeStandardFanout(await connectDB(), form.get("part"));
	if (result.error) return fail(400, { message: result.error });
	redirect(303, `/admin/backflush?part=${result.part}`);
} };

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

const index = 3;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-DwAiKA0D.js')).default;
const server_id = "src/routes/admin/backflush/+page.server.js";
const imports = ["_app/immutable/nodes/3.BPdFvGvU.js","_app/immutable/chunks/7c3xvLyf.js","_app/immutable/chunks/DHw-IyYA.js","_app/immutable/chunks/CuyqONxg.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=3-DoDEWgIY.js.map
