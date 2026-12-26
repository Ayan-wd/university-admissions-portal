import { statuses } from "./model";
export default function Status({ value }: { value: keyof typeof statuses }) {
  return <span className={"badge " + value}>{statuses[value]}</span>;
}
