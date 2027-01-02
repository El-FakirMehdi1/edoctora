import { Outlet } from 'react-router-dom'
import Workspace from '@/components/layout/Workspace'
export default function DirecteurCedLayout() {
  return (
    <Workspace role="ced">
      <Outlet />
    </Workspace>
  )
}
