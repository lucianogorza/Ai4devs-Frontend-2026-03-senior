import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Positions from './components/Positions';
import PositionDetail from './components/PositionDetail';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/positions" element={<Positions />} />
        <Route path="/positions/:id" element={<PositionDetail />} />
        <Route path="/" element={<Positions />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
