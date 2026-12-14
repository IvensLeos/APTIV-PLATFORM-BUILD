import { d as getOperationalDayFor, g as getOperationalDateUTC, a as plantNowAsUtc } from './plantTime-BJ2QX3WY.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { d as dayIsUnlocked } from './reviewUnlock-B2TcBdjn.js';
import { j as json } from './index-CRFfcpCQ.js';
import './shifts-CgEJP68f.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';
import './index-DBqjc0Yf.js';

//#region src/routes/api/oee/update/+server.js
function cleanFailureLink(link) {
	if (!link || typeof link !== "object") return null;
	const identifier = String(link.identifier || "").trim();
	if (!identifier) return null;
	return {
		identifier,
		machine: String(link.machine || "").trim().toUpperCase(),
		process: String(link.process || "").trim().toUpperCase(),
		code: String(link.code || "").trim().toUpperCase(),
		displayId: String(link.displayId || "").trim()
	};
}
function cleanTimeLostComment(timeLostComment) {
	if (!Array.isArray(timeLostComment)) return timeLostComment?.toUpperCase() || "";
	return timeLostComment.map((entry) => {
		const split = {
			id: entry?.id,
			code: String(entry?.code || "").toUpperCase(),
			minutes: Number(entry?.minutes) || 0
		};
		const link = cleanFailureLink(entry?.link);
		if (link) split.link = link;
		return split;
	});
}
var PATCH = async ({ request }) => {
	const trace = { collection: "OEES" };
	try {
		const payload = await request.json();
		trace.identifier = payload?.identifier;
		trace.machine = payload?.machine;
		trace.process = payload?.process;
		trace.displayId = payload?.displayId;
		const { identifier, timeLostComment, comments, displayId, machine, process, station, level, type, serverSource, partNumber, family, rate, duration, timeLost, produced, serverProcess } = payload;
		if (!identifier || typeof identifier !== "string") return json({
			success: false,
			error: "Identifier is required as an immutable key"
		}, { status: 400 });
		if (typeof displayId !== "string" || !/^\d{1,2}\/\d{1,2}\/\d{2,4}\s+\d{1,2}:\d{2}(?::\d{2})?(?:AM|PM)/i.test(displayId)) return json({
			success: false,
			error: "displayId is required with format M/D/YYYY HH:MM:SSAM|PM"
		}, { status: 400 });
		if (!machine || typeof machine !== "string") return json({
			success: false,
			error: "machine is required"
		}, { status: 400 });
		const db = await connectDB();
		const [datePart, timePart] = displayId.split(" ");
		const [m, d, y] = datePart.split("/");
		const fullYear = y.length === 2 ? `20${y}` : y;
		const isoDateString = `${fullYear}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T${timePart.replace(/AM|PM/i, "")}.000Z`;
		const realDatetime = new Date(isoDateString);
		if (timePart.includes("PM") && realDatetime.getUTCHours() < 12) realDatetime.setUTCHours(realDatetime.getUTCHours() + 12);
		else if (timePart.includes("AM") && realDatetime.getUTCHours() === 12) realDatetime.setUTCHours(0);
		const { year: opYear, month: opMonth, day: opDay } = getOperationalDayFor({
			year: parseInt(fullYear, 10),
			month: parseInt(m, 10),
			day: parseInt(d, 10),
			hour: realDatetime.getUTCHours(),
			minute: realDatetime.getUTCMinutes()
		});
		const calculatedOeeDateUTC = new Date(Date.UTC(opYear, opMonth - 1, opDay));
		if (calculatedOeeDateUTC.getTime() !== getOperationalDateUTC().getTime()) {
			if (!await dayIsUnlocked(db, calculatedOeeDateUTC)) return json({
				success: false,
				error: "This operating day is closed"
			}, { status: 403 });
		}
		const localTimestamp = plantNowAsUtc();
		const processedTimeLostComment = cleanTimeLostComment(timeLostComment);
		const result = await db.collection("OEES").updateOne({ IDENTIFIER: identifier }, { $set: {
			DATETIME: realDatetime,
			MACHINE: machine?.toUpperCase(),
			PROCESS: process?.toUpperCase(),
			STATION: station,
			LEVEL: level,
			TYPE: type,
			SERVER_SOURCE: serverSource || "MANUAL_ENTRY",
			SERVER_PROCESS: serverProcess || process?.toUpperCase(),
			DISPLAY_ID: displayId,
			PARTNUMBER: partNumber,
			FAMILY: family,
			RATE: Number(rate) || 0,
			DURATION: Number(duration) || 0,
			PRODUCED: Number(produced) || 0,
			TIME_LOST: Number(timeLost) || 0,
			TIME_LOST_COMMENT: processedTimeLostComment,
			COMMENTS: comments?.toUpperCase() || "",
			OEEDATE: calculatedOeeDateUTC,
			UPDATED_AT: localTimestamp
		} }, { upsert: true });
		return json({
			success: true,
			upserted: result.upsertedCount > 0,
			modified: result.modifiedCount > 0
		});
	} catch (error) {
		console.error(logLine("oee", "escritura fallida", trace), error);
		return json({
			success: false,
			error: error.message
		}, { status: 500 });
	}
};

export { PATCH };
//# sourceMappingURL=_server-B3TBXmC3.js.map
