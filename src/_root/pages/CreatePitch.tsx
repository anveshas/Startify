import PitchForm from "@/components/forms/PitchForm";
import { useUserContext } from "@/context/userContext";

const CreatePitch = () => {
  const { user } = useUserContext();

  return (
    <div className="flex flex-1">
      <div className="common-container">
        <div className="max-w-5xl flex-start gap-3 justify-start w-full">
          <img
            src="/assets/icons/add-post.svg"
            width={36}
            height={36}
            alt="add"
          />
          <h2 className="h3-bold md:h2-bold text-left w-full">Upload Pitch</h2>
        </div>
        {user.role === "founder" ? (
          <PitchForm action="Create" />
        ) : (
          <p className="text-light-4">Only founders can upload pitches.</p>
        )}
      </div>
    </div>
  );
};

export default CreatePitch;
