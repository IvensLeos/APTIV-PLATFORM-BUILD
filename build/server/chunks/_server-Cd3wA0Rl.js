import { p as parseIsoDateUTC, b as getOperationalDateStr } from './plantTime-C7qAh_cg.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-BvaPBFyI.js';
import { f as failureCauseSuffix } from './captureFormat-DpeHO-36.js';
import './shifts-BYGd7DZC.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';

//#region src/routes/api/export/csv/+server.js
var EXPORTABLE_COLLECTIONS = [
	"OEES",
	"FAILURECODES",
	"ITEMS",
	"PART_CONVERSIONS",
	"RATES",
	"STATIONS"
];
var GET = async ({ url }) => {
	const collectionName = url.searchParams.get("collection");
	const fieldsParam = url.searchParams.get("fields");
	const fromDate = url.searchParams.get("from");
	const toDate = url.searchParams.get("to");
	const countOnly = url.searchParams.get("count") === "1";
	if (!collectionName || !countOnly && !fieldsParam) return new Response("Parámetros de colección y campos obligatorios.", { status: 400 });
	if (!EXPORTABLE_COLLECTIONS.includes(collectionName)) return new Response(`Colección no exportable. Permitidas: ${EXPORTABLE_COLLECTIONS.join(", ")}`, { status: 400 });
	const targetHeaders = countOnly ? [] : fieldsParam.split(",").map((f) => f.trim()).filter(Boolean);
	if (!countOnly && targetHeaders.length === 0) return new Response("Selecciona al menos una columna.", { status: 400 });
	try {
		const db = await connectDB();
		const query = {};
		if (collectionName === "OEES" && (fromDate || toDate)) {
			const start = parseIsoDateUTC(fromDate);
			const end = parseIsoDateUTC(toDate);
			if (!start || !end || start > end) return new Response("Rango de fechas inválido.", { status: 400 });
			const until = new Date(end);
			until.setUTCDate(until.getUTCDate() + 1);
			query.OEEDATE = {
				$gte: start,
				$lt: until
			};
		}
		if (countOnly) {
			const count = await db.collection(collectionName).countDocuments(query);
			return new Response(JSON.stringify({ count }), { headers: {
				"Content-Type": "application/json",
				"Cache-Control": "no-cache"
			} });
		}
		const records = await db.collection(collectionName).find(query).toArray();
		if (records.length === 0) return new Response("No se encontraron registros para la consulta seleccionada.", { status: 404 });
		let csvContent = targetHeaders.join(",") + "\n";
		records.forEach((doc) => {
			const row = targetHeaders.map((header) => {
				let value;
				if (header === "TIME_LOST_COMMENT") {
					const cellComment = doc.TIME_LOST_COMMENT;
					if (!cellComment) value = "";
					else if (Array.isArray(cellComment)) value = cellComment.filter((f) => f.code && f.minutes > 0).map((f) => `${f.minutes}' ${String(f.code).trim()}${failureCauseSuffix(f)}`).join(", ");
					else value = doc.TIME_LOST > 0 ? `${doc.TIME_LOST}' ${String(cellComment).trim()}` : String(cellComment).trim();
				} else if (header.startsWith("QUALITY_")) {
					const subKey = header.replace("QUALITY_", "").toLowerCase();
					value = doc.QUALITY ? doc.QUALITY[subKey] : "";
				} else value = doc[header];
				if (value === void 0 || value === null) return "";
				if (value instanceof Date) return value.toISOString();
				if (typeof value === "object") value = JSON.stringify(value);
				let stringValue = String(value).replace(/"/g, "\"\"");
				if (stringValue.includes(",") || stringValue.includes("\n") || stringValue.includes("\"")) stringValue = `"${stringValue}"`;
				return stringValue;
			});
			csvContent += row.join(",") + "\n";
		});
		const isoDay = /^\d{4}-\d{2}-\d{2}$/;
		const stamp = collectionName === "OEES" && isoDay.test(fromDate || "") && isoDay.test(toDate || "") ? fromDate === toDate ? fromDate : `${fromDate}_${toDate}` : getOperationalDateStr();
		return new Response("﻿" + csvContent, { headers: {
			"Content-Type": "text/csv; charset=utf-8",
			"Content-Disposition": `attachment; filename="CUSTOMEXPORT_${collectionName}_${stamp}.csv"`,
			"Cache-Control": "no-cache"
		} });
	} catch (error) {
		console.error(logLine("export", "csv fallido", {
			collection: collectionName,
			from: fromDate,
			to: toDate,
			fields: targetHeaders.length
		}), error);
		return new Response(`Error interno del servidor: ${error.message}`, { status: 500 });
	}
};

export { GET };
//# sourceMappingURL=_server-Cd3wA0Rl.js.map
