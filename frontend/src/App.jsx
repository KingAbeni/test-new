import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
//import './App.css'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Landing from './Pages/Landing'
import Ver from './Pages/Ver'
import Dashboard from './Pages/Dashboard'
import CourseProfile from './Pages/Course'
import Admin from './Pages/Admin'
import Profile from './Pages/Profile'

function App() {
  const [count, setCount] = useState(0)

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/ver" element={<Ver />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dashboard/course" element={<CourseProfile />} />
        <Route path="/5" element={<Admin />} />
        {/* Add profile routes */}
        <Route path="/profile/me" element={<Profile />} />
        <Route path="/profile/:userId" element={<Profile />} />
        {/* Uncomment the following routes when the components are ready:
        <Route path="/courses" element={<Courses />} />*/}
      </Routes>
    </Router>
  )
}

export default App
