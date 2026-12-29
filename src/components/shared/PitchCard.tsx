import { useUserContext } from "@/context/userContext";
import { formatDate } from "@/lib/utils";
import { Models } from "appwrite";
import { Link } from "react-router-dom";
import PitchStats from "./PitchStats";

type PitchCardProps = {
  pitch: Models.Document;
};

const PitchCard = ({ pitch }: PitchCardProps) => {
  const { user } = useUserContext();

  if (!pitch.creator) return null;

  return (
    <div className="post-card">
      <div className="flex-between">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${pitch.creator.$id}`}>
            <img
              src={
                pitch.creator.imageUrl ||
                "/assets/icons/profile-placeholder.svg"
              }
              alt="creator"
              className="rounded-full w-12 h-12 object-cover"
            />
          </Link>
          <div className="flex flex-col">
            <p>{pitch.creator.name}</p>
            <div className="flex-center gap-2 text-light-3">
              <p className="subtle-semibold lg:small-regular">
                {formatDate(pitch.$createdAt)}
              </p>
              -
              <p className="subtle-semibold lg:small-regular">
                {pitch.location}
              </p>
            </div>
          </div>
        </div>
        <Link
          to={`/update-pitch/${pitch.$id}`}
          className={`${user.id !== pitch.creator.$id && "hidden"}`}
        >
          <img src="/assets/icons/edit.svg" alt="edit" width={20} height={20} />
        </Link>
      </div>

      <div className="small-medium lg:base-medium py-5">
        <Link to={`/pitch/${pitch.$id}`}>
          <p>{pitch.caption}</p>
        </Link>
        <ul className="flex flex-wrap gap-2 mt-2">
          {(pitch.types ?? []).map((type: string) => (
            <li key={type} className="text-light-3">
              #{type}
            </li>
          ))}
        </ul>
      </div>

      <video
        src={pitch.videoUrl}
        className="post-card_video mb-5 max-w-full rounded-[24px]"
        controls
        preload="metadata"
      />

      <PitchStats pitch={pitch} userId={user.id} />
    </div>
  );
};

export default PitchCard;
