import React from 'react';
import Experience from '../components/Experience';
import { GestureResult } from '../types';

interface PageProps {
    gestureData: GestureResult | null;
}

const MagicPage: React.FC<PageProps> = ({ gestureData }) => {
    return <Experience gestureData={gestureData} project="magic" />;
};

export default MagicPage;
