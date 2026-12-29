import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "../ui/textarea";
import FileUploader from "../shared/FileUploader";
import { PitchValidation } from "@/lib/validation";
import { useUserContext } from "@/context/userContext";
import { useToast } from "../ui/use-toast";
import { useNavigate } from "react-router-dom";
import {
  useCreatePitch,
  useUpdatePitch,
} from "@/lib/react-query/queriesAndMutations";
import { Models } from "appwrite";
type PitchFormProps = {
  pitch?: Models.Document;
  action: "Create" | "Update";
};

const PitchForm = ({ pitch, action }: PitchFormProps) => {
  const { mutateAsync: createPitch, isPending: isCreating } = useCreatePitch();
  const { mutateAsync: updatePitch, isPending: isUpdating } = useUpdatePitch();
  const { user } = useUserContext();
  const { toast } = useToast();
  const navigate = useNavigate();

  const form = useForm<z.infer<typeof PitchValidation>>({
    resolver: zodResolver(PitchValidation),
    defaultValues: {
      caption: pitch ? pitch?.caption : "",
      file: [],
      location: pitch ? pitch?.location : "",
      types: pitch ? (pitch.types ?? []).join(",") : "",
    },
  });

  async function onSubmit(values: z.infer<typeof PitchValidation>) {
    try {
      if (action === "Update" && pitch) {
        await updatePitch({
          ...values,
          pitchId: pitch.$id,
          videoId: pitch.videoId,
          videoUrl: pitch.videoUrl,
          file: values.file ?? [],
        });
        toast({ title: "Pitch updated" });
        navigate(`/pitch/${pitch.$id}`);
        return;
      }

      if (!values.file || values.file.length === 0) {
        toast({ title: "Please add a pitch video" });
        return;
      }

      await createPitch({ ...values, userId: user.id });
      toast({ title: "Pitch uploaded" });
      navigate("/");
    } catch (error) {
      toast({
        title: "Something went wrong",
        description: (error as Error).message,
      });
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-9 w-full max-w-5xl"
      >
        <FormField
          control={form.control}
          name="caption"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="shad-form_label">Caption</FormLabel>
              <FormControl>
                <Textarea
                  className="shad-textarea custom-scrollbar"
                  {...field}
                />
              </FormControl>

              <FormMessage className="shad-form_message" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="file"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="shad-form_label">Add Video (mp4, up to 30MB)</FormLabel>
              <FormControl>
                <FileUploader
                  fieldChange={field.onChange}
                  mediaUrl={pitch?.videoUrl}
                />
              </FormControl>

              <FormMessage className="shad-form_message" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="shad-form_label">Add Location</FormLabel>
              <FormControl>
                <Input type="text" className="shad-input" {...field} />
              </FormControl>

              <FormMessage className="shad-form_message" />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="types"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="shad-form_label">
                Add StartUp type (separated by comma ",")
              </FormLabel>
              <FormControl>
                <Input
                  type="text"
                  className="shad-input"
                  placeholder="Domestic,etc"
                  {...field}
                />
              </FormControl>

              <FormMessage className="shad-form_message" />
            </FormItem>
          )}
        />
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
          >
            {isCreating || isUpdating ? "Uploading..." : "Submit"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default PitchForm;
