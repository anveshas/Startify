import InvestorCard from "@/components/shared/InvestorCard";
import Loader from "@/components/shared/Loader";
import { useUserContext } from "@/context/userContext";
import { useGetUsers } from "@/lib/react-query/queriesAndMutations";

const All_Investors = () => {
  const { user } = useUserContext();
  const { data, isPending, isError } = useGetUsers("investor");

  const investors = (data?.documents ?? []).filter((p) => p.$id !== user.id);

  return (
    <div className="common-container">
      <div className="user-container">
        <h2 className="h3-bold md:h2-bold text-left w-full">All Investors</h2>
        {isPending ? (
          <Loader />
        ) : isError ? (
          <p className="text-light-4">Could not load investors</p>
        ) : investors.length === 0 ? (
          <p className="text-light-4">No investors have joined yet</p>
        ) : (
          <ul className="user-grid">
            {investors.map((person) => (
              <li key={person.$id}>
                <InvestorCard person={person} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default All_Investors;
