import { a as plantNowAsUtc, b as getOperationalDateStr, p as parseIsoDateUTC, i as isWeekendUTC } from './plantTime-BJ2QX3WY.js';
import { r as requireRole } from './access-DAZySCgG.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { f as fail } from './index-CRFfcpCQ.js';
import './shifts-CgEJP68f.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';
import './index-DBqjc0Yf.js';

//#region src/routes/admin/holidays/+page.server.js
var WEEKDAYS = [
	"Sun",
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat"
];
var DESCRIPTION = /^[\p{L}\p{N} .,'’\-/&()]+$/u;
var text$1 = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
function cleanDate(value) {
	const date = text$1(value);
	const parsed = parseIsoDateUTC(date);
	if (!parsed || parsed.toISOString().slice(0, 10) !== date) return "";
	return date;
}
function cleanDescription(value) {
	const description = text$1(value).toUpperCase();
	if (!description || description.length > 120 || !DESCRIPTION.test(description)) return "";
	return description;
}
function describe(iso) {
	const parsed = parseIsoDateUTC(iso);
	if (!parsed) return {
		weekday: "",
		weekend: false
	};
	return {
		weekday: WEEKDAYS[parsed.getUTCDay()],
		weekend: isWeekendUTC(parsed)
	};
}
var load = async ({ locals }) => {
	requireRole(locals, ["SUPERVISOR", "ADMIN"]);
	try {
		const docs = await (await connectDB()).collection("HOLIDAYS").find({ key: "HOLIDAYS" }).sort({ value: 1 }).toArray();
		return {
			today: getOperationalDateStr(),
			holidays: docs.filter((doc) => typeof doc.value === "string").map((doc) => ({
				date: doc.value,
				description: typeof doc.description === "string" ? doc.description : "",
				...describe(doc.value)
			}))
		};
	} catch (error) {
		console.error(logLine("holidays", "carga fallida", { collection: "HOLIDAYS" }), error);
		return {
			today: getOperationalDateStr(),
			holidays: [],
			error: "Holidays could not be loaded."
		};
	}
};
var actions = {
	save: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const formData = await request.formData();
		const date = cleanDate(formData.get("date"));
		const original = cleanDate(formData.get("original"));
		const description = cleanDescription(formData.get("description"));
		if (!date) return fail(400, {
			action: "save",
			error: "Choose a valid date."
		});
		if (!description) return fail(400, {
			action: "save",
			error: "The holiday name can use letters, numbers, and simple punctuation, up to 120 characters."
		});
		try {
			const collection = (await connectDB()).collection("HOLIDAYS");
			if (await collection.findOne({
				key: "HOLIDAYS",
				value: date
			}, { projection: { _id: 1 } }) && date !== original) return fail(400, {
				action: "save",
				error: "That date is already a holiday. Edit it from the list."
			});
			const fields = {
				key: "HOLIDAYS",
				value: date,
				description,
				updatedAt: plantNowAsUtc()
			};
			if (original) {
				if (!(await collection.updateOne({
					key: "HOLIDAYS",
					value: original
				}, { $set: fields })).matchedCount) return fail(404, {
					action: "save",
					error: "That holiday is no longer on the calendar."
				});
			} else await collection.insertOne(fields);
			const { weekend } = describe(date);
			return {
				action: "save",
				success: true,
				date,
				description,
				weekend
			};
		} catch (error) {
			if (error?.code === 11e3) return fail(400, {
				action: "save",
				error: "That date is already a holiday."
			});
			return fail(500, {
				action: "save",
				error: `Could not save the holiday: ${error.message}`
			});
		}
	},
	remove: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const date = cleanDate((await request.formData()).get("date"));
		if (!date) return fail(400, {
			action: "remove",
			error: "Choose a valid date."
		});
		try {
			if (!(await (await connectDB()).collection("HOLIDAYS").deleteOne({
				key: "HOLIDAYS",
				value: date
			})).deletedCount) return fail(404, {
				action: "remove",
				error: "That holiday is no longer on the calendar."
			});
			return {
				action: "remove",
				success: true,
				date
			};
		} catch (error) {
			return fail(500, {
				action: "remove",
				error: `Could not remove the holiday: ${error.message}`
			});
		}
	}
};

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

const index = 10;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-BC1EJVCD.js')).default;
const server_id = "src/routes/admin/holidays/+page.server.js";
const imports = ["_app/immutable/nodes/10.BLGodPrD.js","_app/immutable/chunks/B4UMzVJC.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/DvcP6S43.js","_app/immutable/chunks/3bfzTCuz.js","_app/immutable/chunks/CmgUDtOB.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=10-DKfsyJmB.js.map
