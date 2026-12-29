import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Loader from "@/components/shared/Loader";
import PitchStats from "@/components/shared/PitchStats";
import { useUserContext } from "@/context/userContext";
import { useToast } from "@/components/ui/use-toast";
import {
  useDeletePitch,
  useGetPitchById,
} from "@/lib/react-query/queriesAndMutations";
import { formatDate } from "@/lib/utils";

const PitchDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useUserContext();

  const { data: pitch, isPending, isError } = useGetPitchById(id || "");
  const { mutateAsync: deletePitch, isPending: isDeleting } = useDeletePitch();

  if (isPending) return <Loader />;

  if (isError || !pitch || !pitch.creator) {
    return (
      <div className="post_details-container">
        <p className="text-light-4">Pitch not found</p>
      </div>
    );
  }

  const isOwner = user.id === pitch.creator.$id;

  const handleDelete = async () => {
    if (!window.confirm("Delete this pitch?")) return;
    try {
      await deletePitch({ pitchId: pitch.$id, videoId: pitch.videoId });
      navigate("/");
    } catch (error) {
      toast({
        title: "Could not delete pitch",
        description: (error as Error).message,
      });
    }
  };

  return (
    <div className="post_details-container">
      <div className="hidden md:flex max-w-5xl w-full">
        <Button
          onClick={() => navigate(-1)}
          variant="ghost"
          className="shad-button_ghost"
        >
          <img src="/assets/icons/back.svg" alt="back" width={24} height={24} />
          <p className="small-medium lg:base-medium">Back</p>
        </Button>
      </div>

      <div className="post_details-card">
        <video
          src={pitch.videoUrl}
          controls
          className="post_details-img"
          preload="metadata"
        />

        <div className="post_details-info">
          <div className="flex-between w-full">
            <Link
              to={`/profile/${pitch.creator.$id}`}
              className="flex items-center gap-3"
            >
              <img
                src={
                  pitch.creator.imageUrl ||
                  "/assets/icons/profile-placeholder.svg"
                }
                alt="creator"
                className="w-8 h-8 lg:w-12 lg:h-12 rounded-full object-cover"
              />
              <div className="flex gap-1 flex-col">
                <p className="base-medium lg:body-bold text-light-1">
                  {pitch.creator.name}
                </p>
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
            </Link>

            <div className="flex-center gap-4">
              {isOwner && (
                <>
                  <Link to={`/update-pitch/${pitch.$id}`}>
                    <img
                      src="/assets/icons/edit.svg"
                      alt="edit"
                      width={24}
                      height={24}
                    />
                  </Link>
                  <Button
                    onClick={handleDelete}
                    variant="ghost"
                    disabled={isDeleting}
                    className="post_details-delete_btn"
                  >
                    <img
                      src="/assets/icons/delete.svg"
                      alt="delete"
                      width={24}
                      height={24}
                    />
                  </Button>
                </>
              )}
            </div>
          </div>

          <hr className="border w-full border-dark-4/80" />

          <div className="flex flex-col flex-1 w-full small-medium lg:base-regular">
            <p>{pitch.caption}</p>
            <ul className="flex flex-wrap gap-2 mt-2">
              {(pitch.types ?? []).map((type: string) => (
                <li key={type} className="text-light-3 small-regular">
                  #{type}
                </li>
              ))}
            </ul>
          </div>

          <div className="w-full">
            <PitchStats pitch={pitch} userId={user.id} />
          </div>

          {!isOwner && (
            <Link to={`/messages/${pitch.creator.$id}`}>
              <Button type="button" className="shad-button_primary">
                Message {pitch.creator.name}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default PitchDetails;
