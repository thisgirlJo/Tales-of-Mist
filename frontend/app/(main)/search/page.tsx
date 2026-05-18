"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";

import { novelsService } from "@/services/novels.service";
import { Input } from "@/components/ui/Input";
import { NovelCard } from "@/components/novel/NovelCard";

export default function SearchPage() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  // Debounce input → query
  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const { data, isFetching } = useQuery({
    queryKey: ["search", query],
    queryFn: () => novelsService.search(query),
    enabled: query.length > 0,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Search</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-500 pointer-events-none" />
        <Input
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search by title, description…"
          className="pl-9"
        />
      </div>

      {query.length === 0 && (
        <p className="text-zinc-500 text-sm">Start typing to search.</p>
      )}

      {query.length > 0 && (
        <>
          {isFetching && <p className="text-zinc-500 text-sm">Searching…</p>}
          {data && data.length === 0 && !isFetching && (
            <p className="text-zinc-500 text-sm">No matches for &ldquo;{query}&rdquo;.</p>
          )}
          {data && data.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {data.map((n) => <NovelCard key={n.id} novel={n} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
