import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Globe, ScanSearch } from "lucide-react";

function NewAudit() {
  const [searchParams] = useSearchParams();

  const [url, setUrl] = useState(
    searchParams.get("url") || ""
  );

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div>
        <h1 className="text-3xl font-bold text-white">
          New Website Audit
        </h1>

        <p className="mt-2 text-sm text-slate-300">
          Enter the website you want to analyze.
        </p>
      </div>

      {/* Audit Form */}

      <section className="rounded-xl border border-slate-200 bg-white p-6 text-black shadow-sm">

        <label
          htmlFor="website-url"
          className="mb-3 block font-semibold text-black"
        >
          Website URL
        </label>

        <div className="flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">

          <Globe
            size={20}
            className="shrink-0 text-[#071B49]"
          />

          <input
            id="website-url"
            type="url"
            value={url}
            onChange={(event) =>
              setUrl(event.target.value)
            }
            placeholder="https://example.com"
            className="w-full bg-transparent py-4 text-black caret-black outline-none placeholder:text-slate-400"
          />

        </div>

        <button
          type="button"
          disabled
          className="mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ScanSearch size={20} />

          Run Website Audit
        </button>

        <p className="mt-4 text-sm text-slate-700">
          Audit engine integration is coming in Day 2.
        </p>

      </section>

    </div>
  );
}

export default NewAudit;