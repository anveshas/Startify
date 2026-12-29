import { Models } from "appwrite";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";

type UserCardProps = {
  person: Models.Document;
};

// Card used on the Investors page
const InvestorCard = ({ person }: UserCardProps) => {
  return (
    <div className="user-card">
      <Link to={`/profile/${person.$id}`} className="flex-center flex-col gap-3">
        <img
          src={person.imageUrl || "/assets/icons/profile-placeholder.svg"}
          alt="profile"
          className="rounded-full w-14 h-14 object-cover"
        />
        <div className="flex-center flex-col gap-1">
          <p className="base-medium text-light-1 text-center line-clamp-1">
            {person.name}
          </p>
          <p className="small-regular text-light-3 text-center line-clamp-1">
            @{person.username}
          </p>
        </div>
      </Link>
      <Link to={`/messages/${person.$id}`}>
        <Button type="button" size="sm" className="shad-button_primary px-5">
          Message
        </Button>
      </Link>
    </div>
  );
};

export default InvestorCard;
