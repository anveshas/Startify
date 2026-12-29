import Loader from "@/components/shared/Loader";
import PitchCard from "@/components/shared/PitchCard";
import { useUserContext } from "@/context/userContext";
import { useGetSavedPitches } from "@/lib/react-query/queriesAndMutations";

const Saved = () => {
  const { user } = useUserContext();
  const { data: pitches, isPending } = useGetSavedPitches(user.id);

  return (
    <div className="saved-container">
      <div className="flex gap-2 w-full max-w-5xl">
        <img
          src="/assets/icons/save.svg"
          width={36}
          height={36}
          alt="saved"
          className="invert-white"
        />
        <h2 className="h3-bold md:h2-bold text-left w-full">Saved Pitches</h2>
      </div>

      {isPending ? (
        <Loader />
      ) : !pitches || pitches.length === 0 ? (
        <p className="text-light-4">No saved pitches yet</p>
      ) : (
        <ul className="flex flex-col items-center gap-9 w-full max-w-5xl">
          {pitches.map((pitch) => (
            <li key={pitch.$id} className="w-full flex justify-center">
              <PitchCard pitch={pitch} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Saved;
