import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Loader from "@/components/shared/Loader";
import PitchCard from "@/components/shared/PitchCard";
import { useUserContext } from "@/context/userContext";
import {
  useGetUserById,
  useGetUserPitches,
} from "@/lib/react-query/queriesAndMutations";

const Profile = () => {
  const { id } = useParams();
  const { user } = useUserContext();

  const { data: person, isPending, isError } = useGetUserById(id || "");
  const { data: pitches, isPending: isPitchesLoading } = useGetUserPitches(
    id || ""
  );

  if (isPending) return <Loader />;

  if (isError || !person) {
    return (
      <div className="profile-container">
        <p className="text-light-4">User not found</p>
      </div>
    );
  }

  const isMe = user.id === person.$id;

  return (
    <div className="profile-container">
      <div className="profile-inner_container">
        <img
          src={person.imageUrl || "/assets/icons/profile-placeholder.svg"}
          alt="profile"
          className="w-28 h-28 lg:h-36 lg:w-36 rounded-full object-cover"
        />
        <div className="flex flex-col flex-1 gap-4">
          <div>
            <h1 className="h3-bold md:h1-semibold">{person.name}</h1>
            <p className="small-regular md:body-medium text-light-3">
              @{person.username} ·{" "}
              <span className="capitalize">{person.role}</span>
            </p>
          </div>
          {person.bio && (
            <p className="small-medium md:base-medium max-w-screen-sm">
              {person.bio}
            </p>
          )}
          <div className="flex gap-3">
            {isMe ? (
              <Link to={`/update-profile/${person.$id}`}>
                <Button type="button" className="shad-button_dark_4">
                  Edit Profile
                </Button>
              </Link>
            ) : (
              <Link to={`/messages/${person.$id}`}>
                <Button type="button" className="shad-button_primary">
                  Message
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {person.role === "founder" && (
        <div className="flex flex-col items-center gap-9 w-full max-w-5xl">
          <h3 className="h3-bold w-full">Pitches</h3>
          {isPitchesLoading ? (
            <Loader />
          ) : !pitches || pitches.documents.length === 0 ? (
            <p className="text-light-4">No pitches yet</p>
          ) : (
            pitches.documents.map((pitch) => (
              <PitchCard key={pitch.$id} pitch={pitch} />
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Profile;
