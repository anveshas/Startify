import {
  useDeleteSavedPitch,
  useGetUserSaves,
  useLikePitch,
  useSavePitch,
} from "@/lib/react-query/queriesAndMutations";
import { checkIsLiked } from "@/lib/utils";
import { Models } from "appwrite";
import React, { useEffect, useState } from "react";
import Loader from "./Loader";

type PitchStatsProps = {
  pitch: Models.Document;
  userId: string;
};

const PitchStats = ({ pitch, userId }: PitchStatsProps) => {
  const [likes, setLikes] = useState<string[]>(pitch.likes ?? []);

  const { mutate: likePitch } = useLikePitch();
  const { mutate: savePitch, isPending: isSavingPitch } = useSavePitch();
  const { mutate: deleteSavedPitch, isPending: isDeletingSaved } =
    useDeleteSavedPitch();

  const { data: saves } = useGetUserSaves(userId);
  const savedRecord = saves?.find((record) => record.pitch === pitch.$id);

  // keep in sync when fresh data arrives
  useEffect(() => {
    setLikes(pitch.likes ?? []);
  }, [pitch.likes]);

  const handleLikePitch = (e: React.MouseEvent) => {
    e.stopPropagation();

    const newLikes = likes.includes(userId)
      ? likes.filter((id) => id !== userId)
      : [...likes, userId];

    setLikes(newLikes);
    likePitch({ pitchId: pitch.$id, likesArray: newLikes });
  };

  const handleSavePitch = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (savedRecord) {
      deleteSavedPitch(savedRecord.$id);
    } else {
      savePitch({ userId, pitchId: pitch.$id });
    }
  };

  return (
    <div className="flex justify-between items-center z-20">
      <div className="flex gap-2 mr-5">
        <img
          src={
            checkIsLiked(likes, userId)
              ? "/assets/icons/liked.svg"
              : "/assets/icons/like.svg"
          }
          alt="like"
          width={20}
          height={20}
          onClick={handleLikePitch}
          className="cursor-pointer"
        />
        <p className="small-medium lg:base-medium">{likes.length}</p>
      </div>

      <div className="flex gap-2 ">
        {isSavingPitch || isDeletingSaved ? (
          <Loader />
        ) : (
          <img
            src={
              savedRecord
                ? "/assets/icons/saved.svg"
                : "/assets/icons/save.svg"
            }
            alt="save"
            width={20}
            height={20}
            onClick={handleSavePitch}
            className="cursor-pointer"
          />
        )}
      </div>
    </div>
  );
};

export default PitchStats;
