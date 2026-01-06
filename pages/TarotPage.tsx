import React from 'react';
import Experience from '../components/Experience';
import { GestureResult } from '../types';

interface PageProps {
    gestureData: GestureResult | null;
}

const TarotPage: React.FC<PageProps> = ({ gestureData }) => {
    return <Experience gestureData={gestureData} project="tarot" />;
};

export default TarotPage;
