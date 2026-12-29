import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Loader from "@/components/shared/Loader";
import { useToast } from "@/components/ui/use-toast";
import { useUserContext } from "@/context/userContext";
import {
  useGetConversation,
  useGetInbox,
  useGetUserById,
  useSendMessage,
} from "@/lib/react-query/queriesAndMutations";

// /messages            -> list of conversations
// /messages/:id        -> chat with the user with that id
const Messages = () => {
  const { id } = useParams();
  return id ? <Chat otherId={id} /> : <Inbox />;
};

const Inbox = () => {
  const { user } = useUserContext();
  const { data: conversations, isPending } = useGetInbox(user.id);

  return (
    <div className="common-container">
      <div className="user-container">
        <h2 className="h3-bold md:h2-bold text-left w-full">Messages</h2>
        {isPending ? (
          <Loader />
        ) : !conversations || conversations.length === 0 ? (
          <p className="text-light-4">
            No messages yet. Open a profile or a pitch and press "Message" to
            start a conversation.
          </p>
        ) : (
          <ul className="flex flex-col gap-3 w-full">
            {conversations.map(({ user: other, lastMessage }) => (
              <li key={other!.$id}>
                <Link
                  to={`/messages/${other!.$id}`}
                  className="flex items-center gap-4 bg-dark-2 border border-dark-4 rounded-2xl p-4"
                >
                  <img
                    src={
                      other!.imageUrl || "/assets/icons/profile-placeholder.svg"
                    }
                    alt="profile"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="flex flex-col min-w-0">
                    <p className="base-medium">{other!.name}</p>
                    <p className="small-regular text-light-3 line-clamp-1">
                      {lastMessage.senderId === user.id ? "You: " : ""}
                      {lastMessage.text}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const Chat = ({ otherId }: { otherId: string }) => {
  const { user } = useUserContext();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: other, isPending: isOtherLoading } = useGetUserById(otherId);
  const { data: messages, isPending } = useGetConversation(user.id, otherId);
  const { mutateAsync: sendMessage, isPending: isSending } = useSendMessage();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  if (isOtherLoading) return <Loader />;

  if (!other || other.$id === user.id) {
    return (
      <div className="common-container">
        <p className="text-light-4">You can't message this user.</p>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      await sendMessage({
        senderId: user.id,
        receiverId: other.$id,
        text: trimmed,
      });
      setText("");
    } catch (error) {
      toast({
        title: "Message not sent",
        description: (error as Error).message,
      });
    }
  };

  return (
    <div className="flex flex-col flex-1 h-screen">
      <div className="flex items-center gap-4 bg-dark-2 p-4 border-b border-dark-4">
        <Button
          variant="ghost"
          className="shad-button_ghost p-0"
          onClick={() => navigate("/messages")}
        >
          <img src="/assets/icons/back.svg" alt="back" width={24} height={24} />
        </Button>
        <Link to={`/profile/${other.$id}`} className="flex items-center gap-3">
          <img
            src={other.imageUrl || "/assets/icons/profile-placeholder.svg"}
            alt="profile"
            className="w-10 h-10 rounded-full object-cover"
          />
          <p className="base-medium">{other.name}</p>
        </Link>
      </div>

      <div className="flex-1 overflow-scroll custom-scrollbar p-5 flex flex-col gap-3">
        {isPending ? (
          <Loader />
        ) : !messages || messages.length === 0 ? (
          <p className="text-light-4 text-center mt-10">
            Say hello to {other.name}!
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === user.id;
            return (
              <div
                key={m.$id}
                className={`max-w-[75%] px-4 py-2 rounded-2xl small-medium md:base-regular break-words ${
                  mine ? "self-end bg-primary-500" : "self-start bg-dark-4"
                }`}
              >
                {m.text}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="flex gap-3 p-4 bg-dark-2 border-t border-dark-4"
      >
        <Input
          type="text"
          className="shad-input"
          placeholder="Type a message"
          value={text}
          maxLength={2000}
          onChange={(e) => setText(e.target.value)}
        />
        <Button
          type="submit"
          className="shad-button_primary"
          disabled={isSending || !text.trim()}
        >
          Send
        </Button>
      </form>
    </div>
  );
};

export default Messages;
