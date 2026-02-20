import api from './api';
import { getUserData, storeUserData, storeToken } from '../utils/auth';

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export interface ChangeUsernameRequest {
    newUsername: string;
}

export interface ChangeEmailRequest {
    newEmail: string;
}

/**
 * Change user password using dedicated endpoint
 * Endpoint: PUT /api/v1/auth/user/update-password
 * @param currentPassword Current password for verification
 * @param newPassword New password to set
 * @param confirmPassword Confirmation of new password
 */
export const changePassword = async (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
): Promise<void> => {
    try {
        await api.put('/api/v1/auth/user/update-password', {
            currentPassword,
            newPassword,
            confirmPassword
        });
    } catch (error: any) {
        // Backend returns error message as response body (string or object)
        if (error.response?.data) {
            const errorMessage = typeof error.response.data === 'string'
                ? error.response.data
                : error.response.data.message || 'Password update failed';
            throw new Error(errorMessage);
        }
        throw error;
    }
};

/**
 * Change username using dedicated endpoint
 * Endpoint: PUT /api/v1/auth/user/update-username
 * Returns new JWT token in response
 * @param newUsername New username to set
 * @returns Response containing new token and message
 */
export const changeUsername = async (
    newUsername: string
): Promise<{ token: string; message: string }> => {
    try {
        const response = await api.put('/api/v1/auth/user/update-username', {
            newUsername
        });

        // Backend returns { token: "new_jwt_token", message: "Username updated successfully" }
        const { token } = response.data;

        // Store new token since username change invalidates old one
        if (token) {
            await storeToken(token);
        }

        // Update stored user data with new username
        const userData = await getUserData();
        if (userData) {
            userData.username = newUsername;
            await storeUserData(userData);
        }

        return response.data;
    } catch (error: any) {
        if (error.response?.data) {
            const errorMessage = typeof error.response.data === 'string'
                ? error.response.data
                : error.response.data.message || 'Username update failed';
            throw new Error(errorMessage);
        }
        throw error;
    }
};

/**
 * Change email using dedicated endpoint
 * Endpoint: PUT /api/v1/auth/user/update-email
 * @param newEmail New email to set
 * @returns Success message
 */
export const changeEmail = async (
    newEmail: string
): Promise<{ message: string }> => {
    try {
        const response = await api.put('/api/v1/auth/user/update-email', {
            newEmail
        });

        // Update stored user data with new email
        const userData = await getUserData();
        if (userData) {
            userData.email = newEmail;
            await storeUserData(userData);
        }

        // Backend returns { message: "Email updated successfully" }
        return response.data;
    } catch (error: any) {
        if (error.response?.data) {
            const errorMessage = typeof error.response.data === 'string'
                ? error.response.data
                : error.response.data.message || 'Email update failed';
            throw new Error(errorMessage);
        }
        throw error;
    }
};

/**
 * Delete user account (placeholder - backend endpoint not yet implemented)
 * @param username Username of account to delete
 */
export const deleteAccount = async (username: string): Promise<void> => {
    // TODO: Implement when backend DELETE endpoint is available
    // await api.delete(`/api/v1/auth/user/${username}`);
    throw new Error('Account deletion is not yet available. This feature is coming soon.');
};

