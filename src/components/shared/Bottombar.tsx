import { bottombarLinks } from "@/constants";
import { useUserContext } from "@/context/userContext";
import { NavLink, useLocation } from "react-router-dom";
const Bottombar = () => {
  const { pathname } = useLocation();
  const { user } = useUserContext();
  return (
    <section className="bottom-bar">
      {bottombarLinks
        .filter((l) => user.role === "founder" || l.route !== "/create-pitch")
        .map((link) => {
        const isActive = pathname === link.route;

        return (
          <NavLink
            to={link.route}
            key={link.label}
            className={`${
              isActive && "bg-primary-500 rounded-[10px]"
            } flex-center flex-col gap-1 p-2 transition`}
          >
            <img
              src={link.imgURL}
              alt={link.label}
              width={16}
              height={16}
              className={`${isActive && "invert-white"}`}
            />
            <p className="tiny-medium text-light-2">{link.label}</p>
          </NavLink>
        );
      })}
    </section>
  );
};

export default Bottombar;
