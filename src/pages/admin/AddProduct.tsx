import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { tursoDb } from '@/integrations/turso/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, X, ArrowLeft, Star } from 'lucide-react';
import DraggableImageGrid from '@/components/admin/DraggableImageGrid';
import { uploadToCloudinary, uploadMultipleToCloudinary } from '@/utils/cloudinary';
import { syncSingleProductToAlgolia } from '@/scripts/syncToAlgolia';
import { useLanguage } from '@/context/LanguageContext';
import { SmartTranslationService } from '@/utils/smartTranslation';

const AddProduct: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const { toast } = useToast();
  const { currentLanguage } = useLanguage();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    short_description: '',
    price: '',
    sale_price: '',
    weight: '',
    in_stock: true,
    stock: '',
    preparation: {
      amount: '',
      temperature: '',
      steepTime: '',
      taste: '',
      grams: '',
      ml: ''
    }
  });

  const [mainImages, setMainImages] = useState<File[]>([]);
  const [hoverImageIndex, setHoverImageIndex] = useState<number | null>(null);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePreparationChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      preparation: {
        ...prev.preparation,
        [field]: value
      }
    }));
  };

  const handleMainImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files).slice(0, 5 - mainImages.length);
      setMainImages(prev => [...prev, ...newFiles]);
    }
  };

  const removeMainImage = (index: number) => {
    setMainImages(prev => prev.filter((_, i) => i !== index));
    // If removed image was hover image, reset hover
    if (hoverImageIndex === index) {
      setHoverImageIndex(null);
    } else if (hoverImageIndex !== null && hoverImageIndex > index) {
      // Adjust hover index if it was after the removed image
      setHoverImageIndex(hoverImageIndex - 1);
    }
  };

  // Move image left
  const moveImageLeft = (index: number) => {
    if (index === 0) return;
    
    const newImages = [...mainImages];
    [newImages[index - 1], newImages[index]] = [newImages[index], newImages[index - 1]];
    setMainImages(newImages);
    
    // Adjust hover image index
    if (hoverImageIndex === index) {
      setHoverImageIndex(index - 1);
    } else if (hoverImageIndex === index - 1) {
      setHoverImageIndex(index);
    }
  };

  // Move image right
  const moveImageRight = (index: number) => {
    if (index >= mainImages.length - 1) return;
    
    const newImages = [...mainImages];
    [newImages[index], newImages[index + 1]] = [newImages[index + 1], newImages[index]];
    setMainImages(newImages);
    
    // Adjust hover image index
    if (hoverImageIndex === index) {
      setHoverImageIndex(index + 1);
    } else if (hoverImageIndex === index + 1) {
      setHoverImageIndex(index);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    
    if (dragIndex === dropIndex) return;
    
    const newImages = [...mainImages];
    const draggedItem = newImages[dragIndex];
    newImages.splice(dragIndex, 1);
    newImages.splice(dropIndex, 0, draggedItem);
    setMainImages(newImages);
    
    // Adjust hover image index
    if (hoverImageIndex === dragIndex) {
      setHoverImageIndex(dropIndex);
    } else if (hoverImageIndex !== null) {
      if (dragIndex < hoverImageIndex && dropIndex >= hoverImageIndex) {
        setHoverImageIndex(hoverImageIndex - 1);
      } else if (dragIndex > hoverImageIndex && dropIndex <= hoverImageIndex) {
        setHoverImageIndex(hoverImageIndex + 1);
      }
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!formData.name.trim() || !formData.price) {
      toast({
        title: "Error",
        description: "Name and price are required",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      // Create unique product ID
      const productId = crypto.randomUUID();
      
      // Upload images to Cloudinary
      let imageUrls: string[] = [];

      try {
        // Upload main images
        if (mainImages.length > 0) {
          const uploadedImages = await uploadMultipleToCloudinary(mainImages);
          imageUrls = uploadedImages.map(result => result.secure_url);
        }
      } catch (uploadError) {
        console.error('Error uploading images:', uploadError);
        toast({
          title: "Upload Error",
          description: "Failed to upload images. Please try again.",
          variant: "destructive",
        });
        return;
      }
      
      // Prepare product data for Turso
      const productData = {
        id: productId,
        name: formData.name,
        description: formData.description,
        short_description: formData.short_description,
        price: parseFloat(formData.price),
        sale_price: formData.sale_price ? parseFloat(formData.sale_price) : null,
        stock: parseInt(formData.stock || '0'),
        image_url: imageUrls[0] || '',
        hover_image_url: hoverImageIndex !== null && hoverImageIndex !== 0 && hoverImageIndex < imageUrls.length ? imageUrls[hoverImageIndex] : '',
        additional_images: imageUrls.slice(1).join(','), // Store all images after first as additional
        weight: formData.weight || '',
        is_featured: false,
        is_active: true,
        display_order: 1,
        preparation_amount: formData.preparation.amount,
        preparation_temperature: formData.preparation.temperature,
        preparation_steep_time: formData.preparation.steepTime,
        preparation_taste: formData.preparation.taste,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      // Insert into Turso database using tursoDb helper
      await tursoDb.createProduct(productData);
      
      // Sync to Algolia automatically
      try {
        await syncSingleProductToAlgolia(productId);
        console.log('✅ Product synced to Algolia automatically');
      } catch (algoliaError) {
        console.warn('⚠️ Failed to sync to Algolia, but product was saved:', algoliaError);
        // Don't fail the whole operation if Algolia sync fails
      }
      
      toast({
        title: "Success",
        description: "Product added and synced to search successfully",
      });
      
      // Navigate back to products management
      navigate('/admin/products');
      
    } catch (error: any) {
      console.error('Error adding product to Turso:', error);
      
      toast({
        title: "Error",
        description: error.message || "Failed to add product to database",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => navigate('/admin/products')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Products
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Add New Product</h1>
          <p className="text-gray-600">Create a new product for your store</p>
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Product Details</CardTitle>
          <CardDescription>Enter the product information below</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter product name"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={formData.weight}
                  onChange={(e) => handleInputChange('weight', e.target.value)}
                  placeholder="e.g. 100g, 50g"
                />
              </div>
            </div>

            {/* Prices */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="price">Regular Price * (EUR)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => handleInputChange('price', e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="sale_price">Sale Price (EUR)</Label>
                <Input
                  id="sale_price"
                  type="number"
                  step="0.01"
                  value={formData.sale_price}
                  onChange={(e) => handleInputChange('sale_price', e.target.value)}
                  placeholder="0.00"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="stock">Stock Quantity</Label>
                <Input
                  id="stock"
                  type="number"
                  value={formData.stock}
                  onChange={(e) => handleInputChange('stock', e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>

            {/* Descriptions */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="short_description">Short Description</Label>
                <Input
                  id="short_description"
                  value={formData.short_description}
                  onChange={(e) => handleInputChange('short_description', e.target.value)}
                  placeholder="Brief product summary"
                  maxLength={70}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Full Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Detailed product description"
                  rows={4}
                />
              </div>
            </div>


            {/* Images */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Main Product Images (up to 5)</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleMainImageUpload}
                    className="hidden"
                    id="main-image-upload"
                  />
                  <label htmlFor="main-image-upload" className="cursor-pointer">
                    <div className="text-center">
                      <Upload className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="mt-4">
                        <p className="text-sm text-gray-600">
                          <span className="font-medium text-blue-600 hover:text-blue-500">
                            Click to upload main images
                          </span>{' '}
                          or drag and drop
                        </p>
                        <p className="text-xs text-gray-500">PNG, JPG up to 10MB each</p>
                      </div>
                    </div>
                  </label>
                </div>
                
                {/* Main Images Preview with Drag & Drop */}
                {mainImages.length > 0 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-4">
                      {mainImages.map((file, index) => (
                        <div key={`image-${index}`} className="relative group border border-gray-200 rounded-lg">
                          <img
                            src={URL.createObjectURL(file)}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg cursor-move"
                            draggable="true"
                            onDragStart={(e) => handleDragStart(e, index)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleDrop(e, index)}
                          />
                          
                          {/* Position indicator */}
                          <div className="absolute top-1 left-1 bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded">
                            {index + 1}
                          </div>
                          
                          {/* Hover image indicator */}
                          {hoverImageIndex === index && (
                            <div className="absolute top-1 right-1 bg-yellow-500 text-white text-xs px-1.5 py-0.5 rounded">
                              HOVER
                            </div>
                          )}
                          
                          {/* Control buttons */}
                          <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* Set as hover image */}
                            <button
                              type="button"
                              onClick={() => setHoverImageIndex(hoverImageIndex === index ? null : index)}
                              className={`rounded p-1 text-xs ${
                                hoverImageIndex === index 
                                  ? 'bg-yellow-500 text-white' 
                                  : 'bg-gray-700 text-white hover:bg-yellow-500'
                              }`}
                              title={hoverImageIndex === index ? "Remove hover" : "Set as hover image"}
                            >
                              <Star className="h-3 w-3" />
                            </button>
                            
                            {/* Move left */}
                            {index > 0 && (
                              <button
                                type="button"
                                onClick={() => moveImageLeft(index)}
                                className="bg-blue-600 text-white rounded p-1 text-xs hover:bg-blue-700"
                                title="Move left"
                              >
                                ←
                              </button>
                            )}
                            
                            {/* Move right */}
                            {index < mainImages.length - 1 && (
                              <button
                                type="button"
                                onClick={() => moveImageRight(index)}
                                className="bg-blue-600 text-white rounded p-1 text-xs hover:bg-blue-700"
                                title="Move right"
                              >
                                →
                              </button>
                            )}
                          </div>
                          
                          {/* Remove button */}
                          <button
                            type="button"
                            onClick={() => removeMainImage(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                    
                    {/* Instructions */}
                    <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                      <p><strong>Instructions:</strong></p>
                      <ul className="list-disc list-inside mt-1 space-y-1">
                        <li>Use arrow buttons or drag & drop to reorder images</li>
                        <li>Click the ⭐ star to set a hover image (shows on product card hover)</li>
                        <li>First image will be the main product image</li>
                      </ul>
                    </div>
                  </div>
                )}
                
                {/* Hover Image Info */}
                {hoverImageIndex !== null && mainImages.length > 0 && (
                  <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                    <p className="text-sm text-yellow-800">
                      ⭐ Image {hoverImageIndex + 1} is set as hover image
                    </p>
                  </div>
                )}
              </div>

            </div>

            {/* Tea Preparation (Optional) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tea Preparation (Optional)</CardTitle>
                <CardDescription>Instructions for preparing this tea</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prep_amount">Amount</Label>
                  <Input
                    id="prep_amount"
                    value={formData.preparation.amount}
                    onChange={(e) => handlePreparationChange('amount', e.target.value)}
                    placeholder="e.g. 1 tsp"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="prep_temperature">Water Temperature</Label>
                  <Input
                    id="prep_temperature"
                    value={formData.preparation.temperature}
                    onChange={(e) => handlePreparationChange('temperature', e.target.value)}
                    placeholder="e.g. 80°C"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="prep_steepTime">Steep Time</Label>
                  <Input
                    id="prep_steepTime"
                    value={formData.preparation.steepTime}
                    onChange={(e) => handlePreparationChange('steepTime', e.target.value)}
                    placeholder="e.g. 3-5 minutes"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="prep_taste">Taste Notes</Label>
                  <Input
                    id="prep_taste"
                    value={formData.preparation.taste}
                    onChange={(e) => handlePreparationChange('taste', e.target.value)}
                    placeholder="e.g. Smooth, earthy"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => navigate('/admin/products')}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Product
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AddProduct;