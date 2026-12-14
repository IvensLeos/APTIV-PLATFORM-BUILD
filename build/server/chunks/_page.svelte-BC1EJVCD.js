import { a4 as escape_html, a2 as attr, a7 as ensure_array_like, a5 as attr_class, a6 as clsx$1, X as derived } from './dev-yuvcodp0.js';
import { S as SHIFT_SCHEDULES } from './shifts-CgEJP68f.js';
import './client-tM_pZq2f.js';
import './internal-IV_9SLNh.js';
import './index-DBqjc0Yf.js';

//#region src/routes/admin/holidays/+page.svelte
function hours($$renderer, shifts, special) {
	$$renderer.push(`<ul class="mt-3 space-y-1"><!--[-->`);
	const each_array = ensure_array_like(shifts);
	for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
		let shift = each_array[$$index];
		$$renderer.push(`<li class="flex items-baseline justify-between gap-4 font-mono text-xs font-bold"><span${attr_class(clsx$1(special ? "text-[#FF4F00]" : "text-[#1A1A1A]"))}>${escape_html(shift.id)}</span> <span class="text-[#1A1A1A]">${escape_html(shift.start)}–${escape_html(shift.end)}</span></li>`);
	}
	$$renderer.push(`<!--]--></ul>`);
}
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		const WEEKDAYS = [
			"Sun",
			"Mon",
			"Tue",
			"Wed",
			"Thu",
			"Fri",
			"Sat"
		];
		let query = "";
		let draftDate = "";
		let draftDescription = "";
		let originalDate = "";
		let saving = false;
		const term = derived(() => query.trim().toUpperCase());
		const saveError = derived(() => form?.action === "save" ? form.error : "");
		const saved = derived(() => form?.action === "save" && form.success ? form : null);
		const removed = derived(() => form?.action === "remove" && form.success ? form : null);
		const removeError = derived(() => form?.action === "remove" && form.error ? form.error : "");
		const editing = derived(() => false);
		const draft = derived(() => {
			if (!/^\d{4}-\d{2}-\d{2}$/.test(draftDate)) return null;
			const date = /* @__PURE__ */ new Date(`${draftDate}T00:00:00Z`);
			if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== draftDate) return null;
			const day = date.getUTCDay();
			return {
				weekday: WEEKDAYS[day],
				weekend: day === 0 || day === 6
			};
		});
		const counts = derived(() => {
			const weekday = data.holidays.filter((holiday) => !holiday.weekend).length;
			const upcoming = data.holidays.filter((holiday) => holiday.date >= data.today).length;
			return {
				all: data.holidays.length,
				weekday,
				upcoming
			};
		});
		const visible = derived(() => data.holidays.filter((holiday) => {
			if (!term()) return true;
			return `${holiday.date} ${holiday.weekday} ${holiday.description}`.toUpperCase().includes(term());
		}));
		$$renderer.push(`<div class="min-h-screen bg-[#F4F4F4] p-6 md:p-8"><main class="mx-auto w-full max-w-7xl space-y-8"><header class="flex flex-col gap-4 border-b-4 border-[#1A1A1A] pb-6 lg:flex-row lg:items-end lg:justify-between"><div class="flex flex-col gap-2"><span class="block text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">Special schedule</span> <h1 class="text-4xl font-black tracking-tighter text-[#1A1A1A] uppercase">Holidays</h1> <p class="max-w-3xl text-xs font-bold text-gray-500 uppercase">Saturday and Sunday already use special hours. A holiday on a weekday uses those same hours for the whole plant.
					The next scrape reads the calendar. Past production is not rewritten.</p></div> <p class="font-mono text-5xl font-black tracking-tighter text-[#1A1A1A]">${escape_html(counts().all)} <span class="ml-2 text-[10px] font-black tracking-widest text-gray-400 uppercase">${escape_html(counts().all === 1 ? "Holiday" : "Holidays")}</span></p></header> <section class="grid grid-cols-1 gap-4 md:grid-cols-2" aria-label="Shift hours"><div class="border border-gray-200 bg-white p-5 shadow-xl"><p class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Weekday</p> <h2 class="mt-1 text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Normal schedule</h2> `);
		hours($$renderer, SHIFT_SCHEDULES.NORMAL, false);
		$$renderer.push(`<!----></div> <div class="border border-[#FF4F00] bg-white p-5 shadow-xl"><p class="text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">Weekend and holiday</p> <h2 class="mt-1 text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Special schedule</h2> `);
		hours($$renderer, SHIFT_SCHEDULES.SPECIAL, true);
		$$renderer.push(`<!----></div></section> `);
		if (data.error) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-[11px] font-black text-red-700 uppercase">${escape_html(data.error)}</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (removed()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-[#1A1A1A] bg-white px-4 py-3 text-[11px] font-black text-[#1A1A1A] uppercase">${escape_html(removed().date)} removed. A weekday returns to the normal schedule.</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (removeError() && true) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-[11px] font-black text-red-700 uppercase">${escape_html(removeError())}</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-3"><section class="border border-gray-200 bg-white p-6 shadow-xl lg:sticky lg:top-6"><div class="mb-5 flex items-start justify-between gap-3 border-b-2 border-gray-100 pb-3"><div><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">${escape_html(editing() ? "Edit holiday" : "New holiday")}</h2> <p class="mt-1 text-[10px] font-bold text-gray-400 uppercase">${escape_html(counts().weekday)} weekday ${escape_html(counts().weekday === 1 ? "date changes" : "dates change")} the hours · ${escape_html(counts().upcoming)} still ahead</p></div> `);
		if (editing()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<button type="button" class="cursor-pointer text-[9px] font-black tracking-widest text-gray-400 uppercase hover:text-[#1A1A1A]">Cancel</button>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <form method="POST" action="?/save" class="flex flex-col gap-4"><input type="hidden" name="original"${attr("value", originalDate)}/> <div class="flex flex-col gap-1"><label for="holiday-date" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Date</label> <input id="holiday-date" name="date" type="date" required=""${attr("value", draftDate)} class="border border-gray-300 bg-gray-50 p-2.5 font-mono text-xs font-bold text-[#1A1A1A] outline-none focus:border-[#FF4F00]"/></div> <div class="flex flex-col gap-1"><label for="holiday-name" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Name</label> <input id="holiday-name" name="description" required="" maxlength="120"${attr("value", draftDescription)} placeholder="INDEPENDENCE DAY" class="border border-gray-300 bg-gray-50 p-2.5 text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00]"/></div> `);
		if (draft()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-[#FF4F00] bg-orange-50 px-3 py-2 text-[10px] leading-relaxed font-black text-[#1A1A1A] uppercase">`);
			if (draft().weekend) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`${escape_html(draft().weekday)} already uses special hours. The name stays on the calendar.`);
			} else {
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`${escape_html(draft().weekday)} will close T09 at 14:40 and T25 at 22:40.`);
			}
			$$renderer.push(`<!--]--></p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (saveError()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-3 py-2 text-[10px] font-black text-red-700 uppercase">${escape_html(saveError())}</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (saved()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-green-600 bg-green-50 px-3 py-2 text-[10px] font-black text-green-800 uppercase">${escape_html(saved().date)} saved${escape_html(saved().weekend ? " on a weekend" : "")}.</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button${attr("disabled", saving, true)} class="cursor-pointer bg-[#1A1A1A] py-3 text-[10px] font-black tracking-widest text-white uppercase transition-colors hover:bg-[#FF4F00] disabled:cursor-wait disabled:bg-gray-300">${escape_html(editing() ? "Save holiday" : "Add holiday")}</button></form></section> <section class="border border-gray-200 bg-white shadow-xl lg:col-span-2"><div class="flex flex-col gap-4 border-b border-gray-100 p-6 sm:flex-row sm:items-end sm:justify-between"><div><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Calendar</h2> <p class="mt-1 text-[10px] font-bold text-gray-400 uppercase">${escape_html(visible().length)} of ${escape_html(counts().all)}</p></div> <label class="flex flex-col gap-1 text-[9px] font-black tracking-widest text-gray-400 uppercase">Search <input${attr("value", query)} class="w-full border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00] sm:w-64" placeholder="Date or name"/></label></div> <div class="overflow-x-auto"><table class="w-full min-w-[640px] border-collapse text-left"><thead><tr class="bg-[#1A1A1A] text-[9px] font-black tracking-wider text-white uppercase"><th class="p-3">Date</th><th class="p-3">Name</th><th class="p-3">Schedule</th><th class="p-3 text-right">Calendar</th></tr></thead><tbody class="divide-y divide-gray-100 text-[11px]">`);
		const each_array_1 = ensure_array_like(visible());
		if (each_array_1.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let holiday = each_array_1[$$index_1];
				const ahead = holiday.date >= data.today;
				$$renderer.push(`<tr${attr_class(clsx$1(originalDate === holiday.date ? "bg-orange-50/70" : "hover:bg-gray-50"))}><td class="p-3 font-mono font-black text-[#FF4F00]">${escape_html(holiday.date)} <span class="ml-2 text-[9px] font-black tracking-widest text-[#1A1A1A] uppercase">${escape_html(holiday.weekday)}</span> `);
				if (holiday.date === data.today) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<span class="ml-2 text-[8px] font-black tracking-widest text-[#FF4F00] uppercase">Today</span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td><td class="p-3 font-bold text-[#1A1A1A] uppercase">${escape_html(holiday.description || "—")}</td><td class="p-3"><span${attr_class(clsx$1(["inline-block px-2 py-0.5 text-[9px] font-black tracking-wider uppercase", holiday.weekend ? "bg-gray-200 text-[#1A1A1A]" : "bg-[#FF4F00] text-white"]))}>${escape_html(holiday.weekend ? "Already special" : "Switches hours")}</span> `);
				if (!ahead) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<span class="ml-2 text-[9px] font-black tracking-wider text-gray-400 uppercase">Past</span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td><td class="p-3 text-right"><button type="button" class="cursor-pointer text-[9px] font-black tracking-wider text-[#1A1A1A] uppercase hover:text-[#FF4F00]">Edit</button> <button type="button" class="ml-3 cursor-pointer text-[9px] font-black tracking-wider text-gray-400 uppercase hover:text-red-600">Remove</button></td></tr>`);
			}
		} else {
			$$renderer.push("<!--[!-->");
			$$renderer.push(`<tr><td colspan="4" class="p-8 text-center text-[10px] font-bold text-gray-400 uppercase">`);
			if (data.holidays.length === 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`No holidays yet. A weekday without one keeps the normal schedule.`);
			} else {
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`No holidays match this search.`);
			}
			$$renderer.push(`<!--]--></td></tr>`);
		}
		$$renderer.push(`<!--]--></tbody></table></div></section></div></main></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-BC1EJVCD.js.map
