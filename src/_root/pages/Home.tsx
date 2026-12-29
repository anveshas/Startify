import Loader from "@/components/shared/Loader";
import PitchCard from "@/components/shared/PitchCard";
import { useGetRecentPitches } from "@/lib/react-query/queriesAndMutations";
import { Models } from "appwrite";

const Home = () => {
  const { data: pitches, isPending, isError } = useGetRecentPitches();

  return (
    <div className="flex flex-1">
      <div className="home-container">
        <div className="home-posts">
          <h2 className="h3-bold md:h2-bold text-left w-full">Home Feed</h2>
          {isPending ? (
            <Loader />
          ) : isError ? (
            <p className="text-light-4 mt-10 text-center w-full">
              Could not load pitches
            </p>
          ) : pitches.documents.length === 0 ? (
            <p className="text-light-4 mt-10 text-center w-full">
              No pitches yet
            </p>
          ) : (
            <ul className="flex flex-col flex-1 gap-9 w-full">
              {pitches.documents.map((pitch: Models.Document) => (
                <li key={pitch.$id} className="flex justify-center w-full">
                  <PitchCard pitch={pitch} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
