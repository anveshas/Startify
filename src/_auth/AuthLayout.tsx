import { Outlet, Navigate } from "react-router-dom";
import { useUserContext } from "@/context/userContext";
import Loader from "@/components/shared/Loader";

const AuthLayout = () => {
  const { isAuthenticated, isLoading } = useUserContext();

  if (isLoading) return <Loader />;

  return (
    <>
      {isAuthenticated ? (
        <Navigate to="/" />
      ) : (
        <>
          <section className="flex flex-1 justify-center items-center flex-col py-10">
            <Outlet />
          </section>
          <img
            width="50%"
            height="50%"
            className="background-clip hidden xl:block h-screen  object-cover bg-no-repeat"
            src="/assets/images/1.svg"
          />
        </>
      )}
    </>
  );
};

export default AuthLayout;
