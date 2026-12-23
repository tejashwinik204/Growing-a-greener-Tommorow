import React from 'react';
import { Flower2, Apple, Carrot, Trees } from 'lucide-react';
import { PlantCategory } from '../types';

interface PlantCategoryIconProps {
  category?: PlantCategory;
  className?: string;
}

export const PlantCategoryIcon: React.FC<PlantCategoryIconProps> = ({
  category = 'tree',
  className = 'h-3.5 w-3.5'
}) => {
  switch (category) {
    case 'flower':
      return <Flower2 className={className} />;
    case 'fruit':
      return <Apple className={className} />;
    case 'vegetable':
      return <Carrot className={className} />;
    case 'tree':
    default:
      return <Trees className={className} />;
  }
};
