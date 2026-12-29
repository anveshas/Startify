import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Loader from "@/components/shared/Loader";
import { useToast } from "@/components/ui/use-toast";
import { useUserContext } from "@/context/userContext";
import {
  useGetUserById,
  useUpdateUser,
} from "@/lib/react-query/queriesAndMutations";

const UpdateProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, setUser } = useUserContext();

  const { data: person, isPending } = useGetUserById(id || "");
  const { mutateAsync: updateUser, isPending: isUpdating } = useUpdateUser();

  const [name, setName] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  if (isPending) return <Loader />;

  if (!person || person.$id !== user.id) {
    return (
      <div className="common-container">
        <p className="text-light-4">You can only edit your own profile.</p>
      </div>
    );
  }

  const nameValue = name ?? person.name;
  const bioValue = bio ?? person.bio ?? "";
  const previewUrl = file ? URL.createObjectURL(file) : person.imageUrl;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameValue.trim().length < 2) {
      toast({ title: "Name is too short" });
      return;
    }
    try {
      const updated = await updateUser({
        userId: person.$id,
        name: nameValue.trim(),
        bio: bioValue,
        imageId: person.imageId ?? "",
        imageUrl: person.imageUrl,
        file: file ? [file] : [],
      });
      setUser({
        ...user,
        name: updated.name,
        bio: updated.bio ?? "",
        imageUrl: updated.imageUrl,
      });
      toast({ title: "Profile updated" });
      navigate(`/profile/${person.$id}`);
    } catch (error) {
      toast({
        title: "Could not update profile",
        description: (error as Error).message,
      });
    }
  };

  return (
    <div className="flex flex-1">
      <div className="common-container">
        <h2 className="h3-bold md:h2-bold text-left w-full max-w-5xl">
          Edit Profile
        </h2>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-7 w-full max-w-5xl"
        >
          <div className="flex items-center gap-4">
            <img
              src={previewUrl || "/assets/icons/profile-placeholder.svg"}
              alt="profile"
              className="h-24 w-24 rounded-full object-cover"
            />
            <label className="text-primary-500 small-semibold md:base-semibold cursor-pointer">
              Change profile photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div>
            <label className="shad-form_label">Name</label>
            <Input
              type="text"
              className="shad-input mt-2"
              value={nameValue}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="shad-form_label">Bio</label>
            <Textarea
              className="shad-textarea custom-scrollbar mt-2"
              value={bioValue}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="flex gap-4 items-center justify-end">
            <Button
              type="button"
              className="shad-button_dark_4"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="shad-button_primary whitespace-nowrap"
              disabled={isUpdating}
            >
              {isUpdating ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateProfile;
