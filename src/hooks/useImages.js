// hooks/useImages.js

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import localApi from '@/lib/localApi';
import { toast } from 'react-hot-toast';
import { Resources } from '@/lib/permissions';
import { usePermissions } from './usePermissions';

export const useImages = () => {
    const queryClient = useQueryClient();
    const { checkView, checkAdd, checkEdit, checkDelete } = usePermissions();

    // Check permissions (allow media picker for employees with catalog/layout/blog permissions too)
    const canView =
        checkView(Resources.MEDIA) ||
        checkView(Resources.PRODUCTS) ||
        checkView(Resources.CATEGORIES) ||
        checkView(Resources.SUB_CATEGORIES) ||
        checkView(Resources.BRANDS) ||
        checkView(Resources.HOME_LAYOUT) ||
        checkView(Resources.BLOGS);
    const canAdd =
        checkAdd(Resources.MEDIA) ||
        checkAdd(Resources.PRODUCTS) ||
        checkAdd(Resources.CATEGORIES) ||
        checkAdd(Resources.BRANDS) ||
        checkEdit(Resources.HOME_LAYOUT) ||
        checkAdd(Resources.BLOGS);
    const canDelete = checkDelete(Resources.MEDIA);

    const imagesQuery = useQuery({
        queryKey: ['images'],
        queryFn: () => localApi.get('/images'),
        enabled: canView,
        staleTime: 5 * 60 * 1000,
        onError: (err) => toast.error(err?.response?.data?.message || 'Failed to fetch images'),
    });

    const uploadImage = useMutation({
        mutationFn: (data) => localApi.post('/images', data),
        enabled: canAdd,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['images'] });
            imagesQuery.refetch();
            toast.success('Image uploaded');
        },
        onError: (err) => toast.error(err?.response?.data?.message || 'Upload failed'),
    });

    const deleteImage = useMutation({
        mutationFn: ({ publicId }) => localApi.delete('/images', { data: { publicId } }),
        enabled: canDelete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['images'] });
            toast.success('Image deleted');
        },
        onError: err => toast.error(err?.response?.data?.message || 'Delete failed'),
    });

    return {
        imagesQuery,
        uploadImage,
        deleteImage,
        permissions: {
            canView,
            canAdd,
            canDelete
        }
    };
};
