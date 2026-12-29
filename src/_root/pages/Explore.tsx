import { useMemo, useState } from "react";
import { Models } from "appwrite";
import { Input } from "@/components/ui/input";
import Loader from "@/components/shared/Loader";
import PitchCard from "@/components/shared/PitchCard";
import { useGetRecentPitches } from "@/lib/react-query/queriesAndMutations";

const Explore = () => {
  const { data, isPending, isError } = useGetRecentPitches();
  const [searchValue, setSearchValue] = useState("");
  const [selectedType, setSelectedType] = useState("");

  const pitches = useMemo(() => data?.documents ?? [], [data]);

  // every startup type used in any pitch, for the filter buttons
  const allTypes = useMemo(
    () => [...new Set(pitches.flatMap((p) => (p.types ?? []) as string[]))],
    [pitches]
  );

  const filtered = useMemo(() => {
    const term = searchValue.trim().toLowerCase();
    return pitches.filter((p) => {
      if (selectedType && !(p.types ?? []).includes(selectedType)) return false;
      if (!term) return true;
      return [p.caption, p.location, p.creator?.name, ...(p.types ?? [])]
        .filter(Boolean)
        .some((v: string) => v.toLowerCase().includes(term));
    });
  }, [pitches, searchValue, selectedType]);

  return (
    <div className="explore-container">
      <div className="explore-inner_container">
        <h2 className="h3-bold md:h2-bold w-full">Search Startups</h2>
        <div className="flex gap-1 px-4 w-full rounded-lg bg-dark-4">
          <img
            src="/assets/icons/search.svg"
            width={24}
            height={24}
            alt="search"
          />
          <Input
            type="text"
            placeholder="Search by name, caption, location or type"
            className="explore-search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
          />
        </div>

        {allTypes.length > 0 && (
          <div className="flex flex-wrap gap-2 w-full">
            <button
              type="button"
              onClick={() => setSelectedType("")}
              className={`px-4 py-2 rounded-full small-medium ${
                selectedType === "" ? "bg-primary-500" : "bg-dark-4"
              }`}
            >
              All
            </button>
            {allTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type === selectedType ? "" : type)}
                className={`px-4 py-2 rounded-full small-medium ${
                  selectedType === type ? "bg-primary-500" : "bg-dark-4"
                }`}
              >
                #{type}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-9 w-full max-w-5xl mt-9">
        {isPending ? (
          <Loader />
        ) : isError ? (
          <p className="text-light-4 mt-10 text-center w-full">
            Could not load pitches
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-light-4 mt-10 text-center w-full">
            No results found
          </p>
        ) : (
          filtered.map((pitch: Models.Document) => (
            <PitchCard key={pitch.$id} pitch={pitch} />
          ))
        )}
      </div>
    </div>
  );
};

export default Explore;
