import { a4 as escape_html, a7 as ensure_array_like, a2 as attr, a5 as attr_class, a6 as clsx$1, X as derived } from './dev-yuvcodp0.js';
import './plantAreas-Cto66wSw.js';
import './client-tM_pZq2f.js';
import './internal-IV_9SLNh.js';
import './index-DBqjc0Yf.js';

//#region src/routes/admin/stations/+page.svelte
function areaPill($$renderer, value) {
	$$renderer.push(`<span${attr_class(clsx$1(["inline-block px-2 py-0.5 text-[9px] font-black tracking-wider uppercase", value === "FINISH" ? "bg-[#FF4F00] text-white" : "bg-[#1A1A1A] text-white"]))}>${escape_html(value)}</span>`);
}
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		let query = "";
		let areaFilter = "ALL";
		let processFilter = "";
		let original = "";
		let station = "";
		let machine = "";
		let processName = "";
		let area = "BUILD";
		let saving = false;
		const term = derived(() => query.trim().toUpperCase());
		const editing = derived(() => false);
		const saveError = derived(() => form?.action === "save" ? form.error : "");
		const saved = derived(() => form?.action === "save" && form.success ? form : null);
		const removed = derived(() => form?.action === "remove" && form.success ? form : null);
		const removeError = derived(() => form?.action === "remove" && form.error ? form.error : "");
		const canBuild = derived(() => true);
		const canFinish = derived(() => true);
		const shareCount = derived(() => {
			const counts = /* @__PURE__ */ new Map();
			for (const row of data.stations) {
				const key = `${row.process}|${row.machine}`;
				counts.set(key, (counts.get(key) || 0) + 1);
			}
			return counts;
		});
		const counts = derived(() => ({
			all: data.stations.length,
			build: data.stations.filter((row) => row.area === "BUILD").length,
			finish: data.stations.filter((row) => row.area === "FINISH").length
		}));
		const visible = derived(() => data.stations.filter((row) => {
			if (!term()) return true;
			return `${row.station} ${row.machine} ${row.process} ${row.area}`.includes(term());
		}));
		const peers = derived(() => data.stations.filter((row) => machine.trim().toUpperCase() && row.machine === machine.trim().toUpperCase() && row.process === processName && row.station !== original));
		$$renderer.push(`<div class="min-h-screen bg-[#F4F4F4] p-6 md:p-8"><main class="mx-auto w-full max-w-7xl space-y-8"><header class="flex flex-col gap-4 border-b-4 border-[#1A1A1A] pb-6 lg:flex-row lg:items-end lg:justify-between"><div class="flex flex-col gap-2"><span class="block text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">Plant catalog</span> <h1 class="text-4xl font-black tracking-tighter text-[#1A1A1A] uppercase">Stations</h1> <p class="max-w-3xl text-xs font-bold text-gray-500 uppercase">The station code is the ERP name. The machine is what review and the dashboards show. Codes that share a machine have their production added together. The next scrape uses this map. Rows already stored keep their machine name.</p></div> <p class="font-mono text-5xl font-black tracking-tighter text-[#1A1A1A]">${escape_html(counts().all)} <span class="ml-2 text-[10px] font-black tracking-widest text-gray-400 uppercase">${escape_html(counts().all === 1 ? "Station" : "Stations")}</span></p></header> <section class="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Station areas"><!--[-->`);
		const each_array = ensure_array_like([
			{
				id: "ALL",
				label: "All stations",
				count: counts().all,
				detail: "Build and Finish"
			},
			{
				id: "BUILD",
				label: "Build",
				count: counts().build,
				detail: "No area flag on the document"
			},
			{
				id: "FINISH",
				label: "Finish",
				count: counts().finish,
				detail: "Marked AREA FINISH"
			}
		]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let card = each_array[$$index];
			$$renderer.push(`<button type="button"${attr("aria-pressed", areaFilter === card.id)}${attr_class(clsx$1(["cursor-pointer border bg-white p-5 text-left shadow-xl transition-colors", areaFilter === card.id ? "border-[#FF4F00] ring-2 ring-[#FF4F00]" : "border-gray-200 hover:border-[#1A1A1A]"]))}><div class="mb-3 flex items-start justify-between gap-3"><span class="text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">${escape_html(card.label)}</span> <span class="font-mono text-2xl font-black tracking-tighter text-[#1A1A1A]">${escape_html(card.count)}</span></div> <p class="text-[11px] leading-relaxed font-bold text-gray-500">${escape_html(card.detail)}</p></button>`);
		}
		$$renderer.push(`<!--]--></section> `);
		if (data.error) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-[11px] font-black text-red-700 uppercase">${escape_html(data.error)}</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (removed()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-[#1A1A1A] bg-white px-4 py-3 text-[11px] font-black text-[#1A1A1A] uppercase">${escape_html(removed().station)} removed. The next scrape uses that ERP code as the machine name until you map it again.</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (removeError() && true) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-[11px] font-black text-red-700 uppercase">${escape_html(removeError())}</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.missing.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<section class="border border-gray-200 bg-white p-5 shadow-xl"><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Seen in the last 21 days, not mapped</h2> <p class="mt-1 text-[10px] font-bold text-gray-400 uppercase">These ERP codes were stored on a production row and are not in the catalog.</p> <div class="mt-4 flex flex-wrap gap-2"><!--[-->`);
			const each_array_1 = ensure_array_like(data.missing);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let code = each_array_1[$$index_1];
				$$renderer.push(`<button type="button" class="cursor-pointer border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-[10px] font-black text-[#FF4F00] uppercase hover:border-[#FF4F00]">${escape_html(code)}</button>`);
			}
			$$renderer.push(`<!--]--></div></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-3"><section class="border border-gray-200 bg-white p-6 shadow-xl lg:sticky lg:top-6"><div class="mb-5 flex items-start justify-between gap-3 border-b-2 border-gray-100 pb-3"><div><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">${escape_html(editing() ? "Edit station" : "New station")}</h2> <p class="mt-1 text-[10px] font-bold text-gray-400 uppercase">${escape_html(editing() ? `Replacing ${original}` : "One ERP code, one machine")}</p></div> `);
		if (editing()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<button type="button" class="cursor-pointer text-[9px] font-black tracking-widest text-gray-400 uppercase hover:text-[#1A1A1A]">Cancel</button>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <form method="POST" action="?/save" class="flex flex-col gap-4"><input type="hidden" name="original"${attr("value", original)}/> <input type="hidden" name="area"${attr("value", area)}/> <div class="flex flex-col gap-1"><label for="station-code" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Station code</label> <input id="station-code" name="station" required="" maxlength="40"${attr("value", station)} placeholder="RAD_LEAKTEST_01" autocomplete="off" class="border border-gray-300 bg-gray-50 p-2.5 font-mono text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00]"/></div> <div class="flex flex-col gap-1"><label for="station-machine" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Machine</label> <input id="station-machine" name="machine" required="" maxlength="80"${attr("value", machine)} placeholder="LEAKTEST 1" autocomplete="off" class="border border-gray-300 bg-gray-50 p-2.5 text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00]"/></div> <div class="flex flex-col gap-1"><label for="station-process" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Process</label> `);
		$$renderer.select({
			id: "station-process",
			name: "process",
			required: true,
			value: processName,
			class: "cursor-pointer border border-gray-300 bg-gray-50 p-2.5 text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00]"
		}, ($$renderer) => {
			$$renderer.option({
				value: "",
				disabled: true
			}, ($$renderer) => {
				$$renderer.push(`Choose a process`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array_2 = ensure_array_like(data.processes);
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let process = each_array_2[$$index_2];
				$$renderer.option({ value: process.name }, ($$renderer) => {
					$$renderer.push(`${escape_html(process.name)}`);
				});
			}
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</div> <div class="flex flex-col gap-1"><span class="text-[9px] font-black tracking-widest text-gray-400 uppercase">Area</span> <div class="flex border border-gray-300"><!--[-->`);
		const each_array_3 = ensure_array_like(["BUILD", "FINISH"]);
		for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
			let choice = each_array_3[$$index_3];
			const allowed = choice === "BUILD" ? canBuild() : canFinish();
			$$renderer.push(`<button type="button"${attr("disabled", !allowed, true)}${attr("aria-pressed", area === choice)}${attr_class(clsx$1(["flex-1 py-2.5 text-[10px] font-black tracking-widest uppercase", {
				"cursor-pointer bg-[#FF4F00] text-white": area === choice,
				"cursor-pointer text-[#1A1A1A] hover:bg-gray-50": area !== choice && allowed,
				"cursor-not-allowed text-gray-300": !allowed,
				"border-l border-gray-300": choice === "FINISH"
			}]))}>${escape_html(choice)}</button>`);
		}
		$$renderer.push(`<!--]--></div></div> `);
		if (peers().length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-[#FF4F00] bg-orange-50 px-3 py-2 text-[10px] leading-relaxed font-black text-[#1A1A1A] uppercase">${escape_html(peers().length)} other ${escape_html(peers().length === 1 ? "code already lands" : "codes already land")} on ${escape_html(machine.trim().toUpperCase())}. Their production is combined.</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (saveError()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-3 py-2 text-[10px] font-black text-red-700 uppercase">${escape_html(saveError())}</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (saved()) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-green-600 bg-green-50 px-3 py-2 text-[10px] font-black text-green-800 uppercase">${escape_html(saved().station)} saved on ${escape_html(saved().machine)}.</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button${attr("disabled", saving, true)} class="cursor-pointer bg-[#1A1A1A] py-3 text-[10px] font-black tracking-widest text-white uppercase transition-colors hover:bg-[#FF4F00] disabled:cursor-wait disabled:bg-gray-300">${escape_html(editing() ? "Save station" : "Add station")}</button></form></section> <section class="border border-gray-200 bg-white shadow-xl lg:col-span-2"><div class="flex flex-col gap-4 border-b border-gray-100 p-6 sm:flex-row sm:items-end sm:justify-between"><div><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Catalog</h2> <p class="mt-1 text-[10px] font-bold text-gray-400 uppercase">${escape_html(visible().length)} of ${escape_html(counts().all)}</p></div> <div class="flex flex-col gap-3 sm:flex-row sm:items-end"><label class="flex flex-col gap-1 text-[9px] font-black tracking-widest text-gray-400 uppercase">Process `);
		$$renderer.select({
			value: processFilter,
			class: "cursor-pointer border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00]"
		}, ($$renderer) => {
			$$renderer.option({ value: "" }, ($$renderer) => {
				$$renderer.push(`All processes`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array_4 = ensure_array_like(data.processes);
			for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
				let process = each_array_4[$$index_4];
				$$renderer.option({ value: process.name }, ($$renderer) => {
					$$renderer.push(`${escape_html(process.name)}`);
				});
			}
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</label> <label class="flex flex-col gap-1 text-[9px] font-black tracking-widest text-gray-400 uppercase">Search <input${attr("value", query)} class="w-full border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-[#1A1A1A] uppercase outline-none focus:border-[#FF4F00] sm:w-56" placeholder="Code or machine"/></label></div></div> <div class="max-h-[70vh] overflow-auto"><table class="w-full min-w-[720px] border-collapse text-left"><thead class="sticky top-0 z-10"><tr class="bg-[#1A1A1A] text-[9px] font-black tracking-wider text-white uppercase"><th class="p-3">Station code</th><th class="p-3">Machine</th><th class="p-3">Process</th><th class="p-3">Area</th><th class="p-3 text-right">Catalog</th></tr></thead><tbody class="divide-y divide-gray-100 text-[11px]">`);
		const each_array_5 = ensure_array_like(visible());
		if (each_array_5.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
				let row = each_array_5[$$index_5];
				const shared = (shareCount().get(`${row.process}|${row.machine}`) || 1) > 1;
				$$renderer.push(`<tr${attr_class(clsx$1(original === row.station ? "bg-orange-50/70" : "hover:bg-gray-50"))}><td class="p-3 font-mono font-black text-[#FF4F00]">${escape_html(row.station)}</td><td class="p-3 font-bold text-[#1A1A1A] uppercase">${escape_html(row.machine)} `);
				if (shared) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<span class="ml-2 text-[8px] font-black tracking-widest text-gray-400 uppercase">Shared</span>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></td><td class="p-3 font-bold text-[#1A1A1A] uppercase">${escape_html(row.process)}</td><td class="p-3">`);
				areaPill($$renderer, row.area);
				$$renderer.push(`<!----></td><td class="p-3 text-right"><button type="button" class="cursor-pointer text-[9px] font-black tracking-wider text-[#1A1A1A] uppercase hover:text-[#FF4F00]">Edit</button> <button type="button" class="ml-3 cursor-pointer text-[9px] font-black tracking-wider text-gray-400 uppercase hover:text-red-600">Remove</button></td></tr>`);
			}
		} else {
			$$renderer.push("<!--[!-->");
			$$renderer.push(`<tr><td colspan="5" class="p-8 text-center text-[10px] font-bold text-gray-400 uppercase">`);
			if (data.stations.length === 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`No stations yet.`);
			} else {
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`No stations match this view.`);
			}
			$$renderer.push(`<!--]--></td></tr>`);
		}
		$$renderer.push(`<!--]--></tbody></table></div></section></div></main></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-bC90lCIn.js.map
