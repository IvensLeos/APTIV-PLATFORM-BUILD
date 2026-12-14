//#region src/lib/server/reviewUnlock.js
var COLLECTION = "REVIEW_UNLOCKS";
function dayQuery(oeeDate) {
	return { OEEDATE: oeeDate };
}
/** El día operativo tiene la captura reabierta. */
async function dayIsUnlocked(db, oeeDate) {
	if (!db || !oeeDate) return false;
	return !!await db.collection(COLLECTION).findOne({
		...dayQuery(oeeDate),
		active: true
	});
}
async function unlockInfo(db, oeeDate) {
	if (!db || !oeeDate) return null;
	const doc = await db.collection(COLLECTION).findOne({
		...dayQuery(oeeDate),
		active: true
	});
	if (!doc) return null;
	return {
		by: doc.by || "",
		at: doc.at ? new Date(doc.at).toISOString() : ""
	};
}
/** Abre o cierra la captura de un día que ya no es el operativo. */
async function setDayUnlock(db, oeeDate, user, active) {
	await db.collection(COLLECTION).updateOne(dayQuery(oeeDate), { $set: {
		OEEDATE: oeeDate,
		active: !!active,
		by: String(user?.username || "").toUpperCase(),
		at: /* @__PURE__ */ new Date()
	} }, { upsert: true });
}

export { dayIsUnlocked as d, setDayUnlock as s, unlockInfo as u };
//# sourceMappingURL=reviewUnlock-B2TcBdjn.js.map
