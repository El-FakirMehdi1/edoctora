import { Outlet } from 'react-router-dom'
import Workspace from '@/components/layout/Workspace'
export default function DirecteurPoleLayout() {
  return (
    <Workspace role="pole">
      <Outlet />
    </Workspace>
  )
}
