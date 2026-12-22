import { useHead } from '../components/Layout.jsx'
import DepotNight from '../components/DepotNight.jsx'
import RoadTrip from '../components/RoadTrip.jsx'
import RobotSystem from '../components/RobotSystem.jsx'
import OneAnswer from '../components/OneAnswer.jsx'
import { ENDINGS } from '../components/endings.jsx'

// Every service page has its own opening and its own ending. Three open with a scroll scene, robots with our real system.
const SCENES = { 'mobility-energy': DepotNight, 'fleet-management': RoadTrip, 'robotics-logistics': RobotSystem, 'software-digital': OneAnswer }

export default function Service({ service: s }) {
  useHead({ title: s.title, description: s.description })
  const Opening = SCENES[s.slug], Ending = ENDINGS[s.slug]
  return (
    <>
      <Opening service={s} />
      <div id="details" tabIndex={-1}><Ending service={s} /></div>
    </>
  )
}
