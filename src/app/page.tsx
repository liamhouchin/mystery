import { AccountSlot } from "./account-slot";
import FrontDoor from "./front-door";

export default function Page() {
  return <FrontDoor account={<AccountSlot />} />;
}
