import { useParams } from "react-router-dom";
import PitchForm from "@/components/forms/PitchForm";
import Loader from "@/components/shared/Loader";
import { useUserContext } from "@/context/userContext";
import { useGetPitchById } from "@/lib/react-query/queriesAndMutations";

const EditPitch = () => {
  const { id } = useParams();
  const { user } = useUserContext();
  const { data: pitch, isPending, isError } = useGetPitchById(id || "");

  if (isPending) return <Loader />;

  const isOwner = pitch && pitch.creator?.$id === user.id;

  return (
    <div className="flex flex-1">
      <div className="common-container">
        <div className="flex-start gap-3 justify-start w-full max-w-5xl">
          <img
            src="/assets/icons/edit.svg"
            width={36}
            height={36}
            alt="edit"
            className="invert-white"
          />
          <h2 className="h3-bold md:h2-bold text-left w-full">Edit Pitch</h2>
        </div>
        {isError || !isOwner ? (
          <p className="text-light-4">
            This pitch was not found or you can't edit it.
          </p>
        ) : (
          <PitchForm action="Update" pitch={pitch} />
        )}
      </div>
    </div>
  );
};

export default EditPitch;
